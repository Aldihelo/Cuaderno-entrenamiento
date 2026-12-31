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
- **Cada cambio actualiza este archivo** (estructura y funcionamiento), **`docs/CAMBIOS.md`** (detalle técnico de la versión y fila del registro de cambios) y, si afecta al uso, `docs/MANUAL.md`. `CLAUDE.md` debe quedar por debajo de 64 KB (así se sube por referencia): lo que crezca por versión va a `docs/CAMBIOS.md`.
- Idioma de la interfaz, del código comentado y de la documentación: español.

## Qué es

**ASCENDR** (antes «Forja»): aplicación web para planificar y registrar entrenamiento de fuerza y resistencia de varios deportistas. La usan:

| Rol | Quién | Qué puede hacer |
|---|---|---|
| `admin` | El propietario (una cuenta) | Ve y gestiona **todos** los perfiles; crea y elimina perfiles; da y quita poderes de entrenador; asigna el entrenador de cada deportista |
| `entrenador` | Cuentas a las que el admin da poderes | Solo los deportistas **que tiene asignados**: su programación, entrenamiento, evolución y valoraciones; y **su biblioteca** (repositorio propio, v5.01). No crea ni elimina perfiles ni cambia roles |
| `readaptador` | Cuentas con ese rol (v4.01) | Como el entrenador en **Entrenamiento** (sus deportistas) y como el fisioterapeuta en **Fisioterapia** (sus pacientes), con la pantalla de inicio Entrenamiento / Fisioterapia (v5.01). No cambia roles |
| `fisioterapeuta` | Cuentas con ese rol (v4.01) | Solo **Fisioterapia**: sus pacientes (Mis pacientes, Resumen, Anamnesis, Valoración, Diagnóstico, Objetivos y tratamiento, Evolución) y su biblioteca en el menú (ejercicios, test y lesiones, v5.01). No ve el entrenamiento ni cambia roles |
| `deportista` | Cualquier otra cuenta (cliente) | Solo ve lo suyo: su perfil de entrenamiento enlazado (Inicio, Entrenamiento, Evolución) y/o, si es paciente, «Mis ejercicios» de fisioterapia (con los dos, la pantalla de inicio). El paciente sin cuenta usa el enlace de invitado |

- URL pública: https://aldihelo.github.io/Cuaderno-entrenamiento/
- Repositorio: `Aldihelo/Cuaderno-entrenamiento` (rama `main` = producción).

## Stack tecnológico

- **Frontend**: HTML + CSS + JavaScript sin *framework* ni compilación (*vanilla*, scripts clásicos con `"use strict"`). Un solo `index.html` con los estilos y 46 archivos `js/appNN.js`.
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
sw.js                 service worker. v5.04: una caché por versión («ascendr-» + VERSION) con TODOS los archivos de la lista
                      PRECACHE, descargados juntos al instalarse (cache:'reload'); los propios se sirven desde ella (abre al
                      instante, sin mezclar versiones); lo que no está en la lista, red primero (4 s). AL PUBLICAR: VERSION = APP_VER
                      y PRECACHE al día con index.html. supabase-js de jsDelivr: caché + actualización
index.html            estilos base + cabecera (logo, menú) + carga de scripts
css/ascendr.css       tema ASCENDR: oscuro, acentos dorados (--gold), logo en la pantalla de acceso
css/v3.css            estilos de la v3.01 a la v3.03 (series, batería del C.E., variables, vídeo, sesión completada, ficha, perfiles,
                      tabla del registro, descansos dorados, casillas centradas)
css/v4.css            estilos de la v4.01 y v5.01 (subir/bajar dorados, plegados, clases, series a la izquierda, fichas del repositorio,
                      fisioterapia: calendario, seguimiento; v5.01: pantalla de inicio, botón de inicio, barra de la biblioteca;
                      v5.02: body.modo-fis = Fisioterapia en azul verdoso, .fiscard, .tile b.largo;
                      v5.03: .aslot/.agrid/.aopt de Perfiles, .pill.ter/.dot.ter, .pgrid de Datos del paciente)
css/v5.css            v5.05 · móvil (≤ 640 px): registro compacto (.regm, .mpau, .mreal), panel inferior (#exSheet, .xsheet),
                      bienestar plegado (.wmin), cabecera en una línea, ventanas con botones fijos, tarjetas (.tcards), microciclo
                      en filas (.tgrid) y primera columna fija en tablas anchas; v5.09: .plist (listas con scroll de las ventanas, filas a la altura del contenido)
icon.svg              logo e icono de la app (también en manifest.webmanifest)
icon-fis.svg          v5.06: el mismo logo en azul verdoso; logoFis() (app39.js) lo pone en .brand-logo y en el icono de la pestaña
                      cuando body.modo-fis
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
js/app34.js           v4.01: ↓ junto a cada ↑ (MV_DN: itDn, dayDn, ldDn, clBlkDn, clExDn) con formato dorado (.mv); plegar apartados
                      (.sec.card) y bloques (.blk) con el estado en este dispositivo (localStorage «ascendr.plegados»; el bloque
                      complementario sale plegado); Evolución › Bienestar (semana o mes, periodNav 'evb'); P.cargaVisible
js/app35.js           v4.01: repositorio ampliado: ficha de test (tipo, evalúa, positivo, signos, validez, fiabilidad, referencia,
                      resultado num/posneg, complementarios, lesiones), lesiones con variantes y «Test recomendados» (recTests),
                      editor de variantes, asignar lesión eligiendo variante, test recomendados en la lesión del deportista, pnSel
js/app36.js           v4.01: Perfiles unificados (personas(): perfil + cuenta + paciente), rol con desplegable (cambiar_rol),
                      entrenador y fisioterapeuta asignables, archivar (perfil o usuarios.archivado) y eliminar todo (perDel)
js/app37.js           v4.01: fisioterapia (REALROL, MODO 'ent'/'fis', pacientes, ficha con Resumen, Anamnesis, Valoración,
                      Diagnóstico, Objetivos y tratamiento —calendario, terapia activa, seguimiento—, Evolución), «Mis ejercicios»
                      del paciente, enlace de invitado ?p=<token> (plan_invitado), avisos «fis:» en la campana
js/app38.js           v5.01: pantalla de inicio (HOME, homeView, #homeBtn junto a la campana, último apartado en PREFS.modo) y
                      biblioteca propia (bibliotecaCheck/Elegir, rpc iniciar_biblioteca, «Traer novedades»); repositorio sin perfiles
js/app39.js           v5.02: paciente que también entrena (ficha y perfil enlazados por pacientes.deportista_id): «Añadir a
                      Entrenamiento/Fisioterapia», «Compartir con el entrenador» (fisio_resumen_entrenador), tarjetas cruzadas
js/app40.js           v5.03: Perfiles con huecos Entrenamiento/Fisioterapia y ventana «Asignar» (A.asg, asgApply), un profesional
                      (unProf: sin terapia activa), terapia dentro del entrenamiento (terapiaDe, terCard, dayStatus), plan del
                      entrenador para el fisio (planProx), Vista paciente (#vpBtn), dosis por paciente, datos personales y nº de historia
js/app41.js           v5.04: arranque rápido: envoltorio exterior de afterLogin (BOOTING, «Cargando tus datos…», render diferido,
                      espera a BOOTJOBS), precarga en paralelo de 9 consultas fijas (BOOTMEMO + proxy de sb.from solo durante el
                      arranque) y versionCheck (red de seguridad si sw.js no cambió de VERSION)
js/app42.js           v5.05 · móvil (MOB(): matchMedia ≤ 640 px; al cruzar el límite se repinta): regTable → regTableM (B),
                      panel inferior por ejercicio (EXP, sheetUI, A.exPan/exK/exNav/exStep/exDel/exClose; H), bienestar plegado
                      (WOPEN), pestaña activa a la vista, body.hl (oculta p.lead), mobTables (.tcards, .tgrid)
js/app43.js           v5.07: sesiones complementarias aparte (días virtuales «<día>~<cid>» en allPlanDays/findPlan, mainView,
                      NOCOMP en weekStats y reportHtml, PLANRAW en planHashes, A.compLog → sesión 'extra' con compDe), test añadido
                      tarde (lateTests, A.testLate), «Cambiar ejercicio» con buscador (A.regPick; A.nameEd en log.*), buscador de test;
                      v5.07 (sw 5.07.1): nota de cada test realizado (t.nota, envoltorio de sessCard)
                      v5.08: bloques complementarios por día de la semana (cp.wds; compWds, weekComps, compDayId, loggedIds;
                      ids «cw~meso~semana~cid~día», o «<día>~<cid>» en datos anteriores)
js/app44.js           v5.08: diagnóstico diferencial (tabla diferenciales → DIFS, loadDifs dentro de loadCat): pestaña del
                      Repositorio por región y cuadro (ddView, ddCard, editor DDRAFT con data-dd), «Se confunde con» en lesDetail,
                      «Útil para diferenciar» en testDetail, tarjeta en Fisioterapia › Diagnóstico (diagView; A.ddFisAdd → Valoración)
js/app45.js           v5.11: deportistas (REALROL «deportista» o Vista deportista): sin pantalla de inicio (HOME), botón de la casa
                      ni repositorio; si es mixto (canModo) entra en el último apartado y lleva el selector .modosw «Mi entrenamiento |
                      Mis ejercicios» (esCliente, clienteMixto; wrappers de afterLogin, irInicio, A.go y render)
js/app46.js           v6.01: Evolución › Carga (pmcCard: forma/fatiga/estado si P.pmcOn; planDoneCard), gráficas de Resistencia
                      zon/dec/best (RES_NEW, barsSvg), plataforma de fuerza VALD (valdParse, valdPreview, valdView; Valoraciones ›
                      «Plataforma (VALD)» y Evolución › Fuerza #valdEvo); claves f.vald, r.zon, r.dec, r.best, c.pmc, c.plan; DSI (dsiView, P.dsiCut) y A.valdMan
js/app47.js           v6.02: curvas F-t de VALD (ftParse, ftDetect → ftCMJ/ftIMTP, ftPick; tabla vald_curvas, índice P.valdFt,
                      caché FTC; ftBlock/ftDraw dentro de cada test; 6.02.1: FT_COL, lectura FTP y zoom FTZ; 6.03.1: lectura al pasar el ratón, .fthov) y notas de cada test (P.vald[].nota, A.valdNota)
js/app48.js           v6.03: historial único por ejercicio (ehAll: P.vbt + ítems con dLoad + autoevaluación; ehRows junta fecha y
                      carga; A.ehEdit/ehDel/ehAdd; evoOff oculta lo de una sesión); rmSeries sale de aquí;
                      6.04: el C.E. de una sesión ya no estima el RM (ehRM: solo int, autoevaluación; + perfil c-v);
                      reps hechas > posibles con el RM → aviso (app33 .rmup, app42); sin RM en principales → «Sin RM»;
                      6.04.1: ehRM con nRM hasta el fallo (autoevaluación o P.vbt[].fallo) solo si ≤ RM_NRM_MAX (10)
js/app49.js           v7.01: pestaña Rendimiento (V.rendimiento) = Evolución + Valoraciones por capacidad (P.ui.evoTab);
                      junta V.evolucion/V.valoraciones sin cabeceras ni duplicados; ALIAS y render llevan
                      evolucion/valoraciones aquí; REND_NOVALD quita valdView(true) a quien edita; «+ Nueva valoración»;
                      7.02: perfil VBT en #evoEj (#rendVbt); valsw en #visPanel; 7.03: REND_ICON, una tarjeta .rrm (P.ui.rendRm), rendReset (capacidad/pestaña/deportista),
                      marca «RM» del repositorio (A.repoRm); rmEjOn (app48) filtra RM y resumen;
                      7.03.1: VAM y calculadora en #vamPan (P.ui.vamPan, .rcaprow)
js/app09.js           arranque: addProfile, delegación de clics, route(), Object.assign(A,XA), boot()
supabase/migrations/  SQL aplicado a la base de datos, en orden (fuente de verdad del esquema añadido)
docs/                 MANUAL.md, CAMBIOS.md (detalle por versión y registro de cambios), PRIVACIDAD.md, auditorías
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
| `usuarios` | id (= auth.users), email (único, sin distinguir mayúsculas), nombre, rol `admin`/`entrenador`/`readaptador`/`fisioterapeuta`/`deportista`, `archivado` (v4.01) | Ver: uno mismo o el admin. Modificar: solo `admin` |
| `deportistas` | perfil: id, nombre, email (para enlazar), user_id, **entrenador_id**, `datos` jsonb (mesos, goals, vbt, vam, manual, res, distRows, bio, vbtMvt…) | Ver: admin, su entrenador o el propio deportista. Editar: admin o su entrenador (sin poder reasignarlo). Crear: admin; un entrenador, solo su propio perfil (su correo, asignado a sí mismo, si no existe ya; `privado.mi_correo_libre()`). Eliminar: solo admin |
| `registros` | una fila por perfil y fecha: `datos` = sesiones del día | Admin, su entrenador o el propio deportista |
| `bienestar` | registros de bienestar (fatiga, sueño, estrés, dolor, HRV, RPE…) | Admin, su entrenador o el propio deportista |
| `garmin` | puntos de actividades TCX/GPX | Admin, su entrenador o el propio deportista |
| `vald_curvas` | curvas F-t de VALD: repeticiones recortadas (l, r en N), hz, peso | Admin, su entrenador o el propio deportista |
| `ejercicios` | biblioteca de cada profesional (v5.01: `propietario`, por defecto `auth.uid()`): nombre (único por propietario), descripción, vídeo (solo http/https), tipo (`fuerza`, `movilidad`, `activacion`, `estiramiento` o id de `tipos`), miembro (`inf`/`sup`/`mix`: mixto, usa la tabla de MS), planos (text[]: sagital, frontal, transversal), `rm` (bool, v7.03: su RM se sigue en Rendimiento; migración `ejercicios_marca_rm`, también en `iniciar_biblioteca`) | Ver: su dueño, sus deportistas y sus pacientes (`privado.ve_biblioteca`). Crear, editar y borrar: solo el dueño, si es profesional |
| `tests` | test de cada biblioteca (v5.01: `propietario`): nombre (único por propietario), protocolo (`descripcion`), unidad, por lado (bilateral), mejor mayor/menor; v4.01: `tipo` (ortopedico/funcional), `evalua`, `positivo`, `signos`, `validez`, `fiabilidad`, `referencia`, `resultado` (num/posneg), `complementarios` y `lesiones` (jsonb de ids de la misma biblioteca) | Como `ejercicios` |
| `lesiones` | lesiones de cada biblioteca (v5.01: `propietario`): nombre (único por propietario), descripción, `fases` jsonb [{id, nombre, objetivos[{id, texto, tipo dico/grad, meta, unidad, testId, campo valor/lsi}], tests[testId]}]; v4.01: `variantes` jsonb [{id, nombre, fases}] (las fases son las de la primera) y `fuente` | Como `ejercicios` |
| `diferenciales` | v5.08: diagnóstico diferencial de cada biblioteca, una fila por cuadro clínico: `propietario`, `region`, `cuadro` (único por propietario, sin mayúsculas), `lesiones` jsonb [lesionId], `datos` jsonb {nota, items[{lesionId, claves, tests[{testId, valor, uso confirma/descarta/orienta}]}], fuentes[{cita, cuartil, tipo, herramienta, calidad}]} | Ver, crear, editar y borrar: solo el propio profesional (no los deportistas ni los pacientes). Se copia con `iniciar_biblioteca` |
| `bibliotecas` | v5.01: cómo empezó cada profesional su biblioteca: `origen` propia (administrador) / copia / blanco, `novedades` (última vez que trajo novedades) | Ver: la propia. Solo la escribe `iniciar_biblioteca` |
| `pacientes` | v4.01: ficha de fisioterapia: nombre (completo: nombre y apellidos), email (enlaza la cuenta al confirmarla), user_id, fisio_id, deportista_id, `datos` jsonb (anam, val, diag, cal, planes; ver `app37.js`; v5.02: compartir; v5.03: `ident` {nombre, apellidos, nacimiento, sexo, doc (DNI/NIE), telefono, profesion, deporte, nivel}, `dosis` sencilla/completa y `dosisVars`; en cada ejercicio de `planes` con dosis completa: int rm/vmp, rm, vmp, pv, xv {variante, lado, contr}), notif (no/sesion/todas), consentimiento, archivado; v5.03: `num_historia` (nº de historia clínica: secuencia `pacientes_historia_seq`, único, el disparador `al_cambiar_num_historia` impide cambiarlo) | Ver: admin, su fisio (`fisio_id`, con rol de fisio) o el propio paciente. Crear: admin o fisio (asignado a sí mismo). Editar: admin o su fisio. Borrar: admin |
| `fisio_resumen_entrenador` | v5.02: lo que el fisio comparte con el entrenador de un paciente enlazado: paciente_id (pk), deportista_id, `datos` jsonb (< 60 kB: fisio, diag, les, eva, tests, obj, nota; solo lo marcado en `pacientes.datos.compartir`), actualizado | Ver: su fisio, el entrenador del perfil enlazado (`es_mi_entrenado`) o el admin. Escribir: su fisio (y el `deportista_id` debe ser el enlazado). Borrar: su fisio |
| `fisio_compartidos` | v4.01: enlace de invitado por paciente: token (≥ 32 caracteres), revocado | Solo su fisio o el admin (`privado.es_mi_paciente`). El invitado entra por `plan_invitado` |
| `fisio_ejecuciones` | v4.01: sesiones completadas por el paciente: plan_id, fecha, datos {ej, eva, nota} (< 20 kB), via cuenta/enlace, visto | Ver: su fisio, admin o el paciente. Insertar: el paciente con cuenta (via «cuenta») o `plan_invitado_guardar`. Marcar visto y borrar: su fisio o admin |
| `clases` | clases sin deportista: nombre, tipo `A`/`B`/`C`/`D`/`Libre`, notas, `bloques` jsonb [{id, nombre, ejercicios[{id, nombre, tiempo}]}] | Solo el admin (`es_superadmin`) ve, crea, edita y borra |
| `papelera` | copia completa de cada perfil eliminado (perfil + registros + bienestar + Garmin), 30 días | Ver, vaciar y restaurar: admin. Solo la rellena el disparador |
| `auditoria` | registro de actividad: quién, cuándo, acción (alta/baja/restauración de perfiles, cambios de rol y de entrenador), 1 año | Ver: admin. Solo la rellenan los disparadores |
| `consentimientos` | usuario, versión de la política de privacidad y fecha de aceptación | Insertar: el propio usuario. Ver: el propio o el admin |
| `preferencias` | una fila por cuenta: `datos` jsonb {leidas: {clave de notificación: ts}, desde: ts} | Solo la propia cuenta (ver, crear, editar) |
| `tipos_bloque` | catálogo común de tipos de bloque: id, nombre, color (#rrggbb), variables jsonb, orden, oculto (eliminado; para los de serie, fila con su id: `fuerza`, `activacion`…) | Ver: cualquier usuario con sesión. Crear: gestor. Cambiar y borrar: solo admin |
| `tipos` | tipos propios creados con «Otro…»: id, clase `ejercicio` (clasificación del repositorio) o `rol` (tipología de ejercicio en la pauta; v5.10: también se añaden desde Configuración con `A.cfgTipoAdd`), nombre (único por clase), orden, oculto. Los de serie se renombran o eliminan con una fila `base-ej-<clave>` / `base-rol-<clave>` | Ver: cualquier usuario con sesión. Crear: gestor. Cambiar y borrar: solo admin |

- **Gestor** = `privado.es_admin()` (rol `admin`, `entrenador` o `readaptador`). **Fisio** = `privado.es_fisio()` (`admin`, `fisioterapeuta` o `readaptador`); `privado.es_mi_paciente(pac)`. v5.01: `privado.es_profesional()` (admin, entrenador, readaptador o fisioterapeuta) y `privado.ve_biblioteca(propietario)`; RPC `biblioteca_base()` (administrador y tamaño de su biblioteca) e `iniciar_biblioteca('copia'|'blanco'|'novedades')` (SECURITY DEFINER: copia la del administrador con ids nuevos y enlaces test-lesión reescritos, `privado.remap_ids`; 'novedades' solo lo que falte por nombre). Vista `perfiles_unificados` (security_invoker): una fila por persona. RPC `plan_invitado(token)` y `plan_invitado_guardar(token, plan, datos)` (SECURITY DEFINER, anon): solo devuelven las sesiones compartidas, nunca la historia clínica. Solo admin = `privado.es_superadmin()`. **Su entrenador** = `privado.es_mi_entrenado(dep)`: el deportista tiene `entrenador_id` = quien llama y este sigue siendo gestor.
- `public.cambiar_rol(p_id, p_rol)`: única vía para cambiar el rol (`entrenador`, `readaptador`, `fisioterapeuta` o `deportista`; v4.01) (SECURITY INVOKER; comprueba que quien llama es admin y nunca toca a otro admin).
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
- v6.01: `vald[]` ({id, tipo, fecha, hora, bw, reps, carga, nombre, met{columna:{m, sd, u, b, a}}}, del CSV de VALD Hub; asimetría con signo: izquierda −) y `pmcOn` (forma, fatiga y estado activada). v6.02: `valdFt[]` ({id, tipo, fecha, hora, reg, hz, n, ok[], s[]}: índice de las curvas; `ok` = repeticiones contadas) y `vald[].nota`. Cada día del microciclo: `rpeP` y `minP` (carga prevista = RPE × min).
- `archivado` (true): el perfil no sale en Inicio ni en Mis deportistas; sí en Perfiles, marcado.
- `goals[]`: {id, mesoId, week, text, status pend/ok/no, req, info}
- `les[]` (lesiones asignadas, copia del protocolo del catálogo): {id, lesionId, nombre, lado ''/izq/der, fecha (de la lesión), alta, hitos[{id, tipo, fecha}], eva[{id, fecha, v 0–10, nota}], fases[{id, nombre, activa, cerrada, cerradaEl, altaBat (fase «Batería de alta»), objetivos[{…, ok, valor}], tests[]}], dolor24 (pedir el dolor a las 24 h), dolor24Desde, plazos[{id, txt, n, u d/s, desde}]}
- Tests programados: `d.tests[]` en cada día del microciclo ({id, testId, nombre, unidad, bilateral, mejor, desc}); en la sesión registrada, `s.tests[]` con `res` {v} o {izq, der} y, desde v5.07, `nota`.
- `vbt[]` (cargas, velocidades, % intensidad…), `vbtMvt{}` (VMT por ejercicio), `vam[]`, `manual[]` ({id, date, concept, value, unit, note, reg?, cid?}: cada valor pertenece a un registro manual por `reg`/`cid`; los antiguos sin `reg` forman un registro implícito por concepto), `manReg[]` ({id, nombre, conceptos[{id, nombre, unidad}]}), `testOcultos{}` (tests que el deportista no ve), `evoOcultos{}` (apartados de Evolución que el deportista no ve: f.ej, f.man, f.reg, r.vel, r.ef, r.km, r.cmp, r.hist, r.vam, r.rec, mr:<id>), `testAsig[]` (ids de tests asignados a mano), `planSig{}` (huella del plan por día, hoy a +60) y `avisos{}` (fecha → cuándo cambió el plan), `umbrales[]` ({id, date, tipo VT1/VT2/LT1/LT2/FTP/Otro, prueba, hr, speed, power, vo2, lac, notas}), `res[]` (histórico de resistencia del Excel), `distRows[]` ({k, l, on}), `bio{}` (nacimiento, estatura, peso, deporte, experiencia, notas; lesión: `injurySel` ''/no/L:<id del Repositorio>/otra, `injuryOtros`, `injuryEva` 0–10, y `injury`/`injuryTxt` derivados para lo antiguo; `fcmax`).
- `log` (tabla `registros`): sesiones con `planRef` {mesoId, w, dayId}, estado done/swapped/skipped/extra, bloques con lo realizado (dSer, dReps, dLoad, dRm, dVmp, dPv, dCeE = repeticiones hechas, dCeT = posibles; dSeg (segundos), por serie `dsx[k]` {reps, seg, load, pv}; en autoevaluación `tries[{load,reps}]`), rpe (esfuerzo percibido), dur, t0 (cuándo se empezó a registrar: duración propuesta), fin (true al guardarla: se muestra plegada como completada), fatiga (1–5, escala visual al final de la sesión), note (comentarios), dolor24 (0–10, si una lesión lo pide); en cada tarea de resistencia, `recExcl[]` (segundos de los esfuerzos que no se cuentan), `rpe` y `durMin` (RPE y duración de la tarea) y `tot.hrMax` (FC máx. del archivo). Cada día puede llevar además `visto{deportista, entrenador}` (cuándo vio cada uno los avisos del día) y `coms[]` ({id, uid, autor, rol entrenador/deportista, txt, ts}): comentarios del calendario; un día puede existir solo con comentarios (`sessions: []`).
- `ci` (tabla `bienestar`).
- **Copia local** (`app29.js`, IndexedDB `ascendr`, almacén `kv`): `cache:<id de usuario>` = última versión recibida del servidor; `pend:<id de usuario>` = cambios hechos sin conexión, por perfil `{base, local}` en formato `snapOf`. Al salir se borra `cache:`; `pend:` solo si no quedan cambios por subir.

## Funcionamiento (resumen por apartado)

- **Cabecera** (`app25.js`): logo, deshacer (icono ↶), campana de notificaciones y menú. El selector de perfil, el aviso «Guardado» y «Actualizar» se ocultan (siguen en el DOM porque otros módulos los usan); los errores de guardado salen en un aviso flotante. Los datos se refrescan solos (`syncPull`: cada minuto, al volver a la pestaña y al recuperar el foco) pidiendo solo las filas con `actualizado` posterior; nunca se pisan cambios sin guardar (se compara con `SAVED` y `HOLD`).
- **Notificaciones** (`app25.js`): deportista → cambios del plan (`P.avisos`) y notas del entrenador en el calendario; entrenador → notas de sus deportistas y sesiones registradas con similitud < 80 % (últimos 30 días; no las de su propio perfil). La campana se resalta con el número de nuevas; pulsar una lleva al día (o abre el día del calendario) y la marca como leída. Lo leído va en la tabla `preferencias` (si no existe, en el dispositivo).
- **Mi entrenamiento** (`app26.js`, `app31.js`): pestaña del gestor junto a «Mis deportistas» con su propio perfil (el del deportista con su correo); no aparece en Inicio ni en Mis deportistas. Desde v3.01 la pestaña abre directamente su Resumen y dentro la barra vuelve a «Inicio» (`app32.js`). El administrador y cada entrenador lo crean con «Crear mi entrenamiento» (el del entrenador se inserta asignado a sí mismo; SQL `20261211_08`).
- **Entrenador asignado** (`app16.js`): cada perfil tiene un entrenador. **Inicio** y **Mis deportistas** muestran los deportistas asignados a la cuenta; el administrador puede cambiar a «Todos los deportistas». Los perfiles que crea el administrador quedan asignados a él; la migración asignó al administrador los perfiles que ya existían.
- **Navegación del entrenador y del administrador** (`app14.js`): fuera de un deportista están **Inicio** (`#general`, resumen de sus deportistas; es donde se entra) y **Mis deportistas**. Programación, Entrenamiento, Rendimiento y el Resumen (antes «Inicio») solo se ven **dentro de un deportista**, al pulsar en él: la barra muestra «← Mis deportistas», su nombre y sus pestañas, y todo lo que se ve es de ese deportista (cada perfil guarda sus propios datos). El selector de la cabecera ya no se muestra (`app25.js`): se cambia de deportista desde «Mis deportistas». Al recargar se mantiene la pestaña (la dirección `#programacion`, etc.). Fuera de un deportista, el admin tiene además la pestaña **Mis clases** (`#clases`). La vista del deportista (rol `deportista` o «Vista deportista»): Inicio, Entrenamiento y Evolución (solo lectura).
- **Inicio / Resumen**: datos del deportista, calendario mensual con estado de cada sesión, resumen semanal, tira de mesociclos y objetivos actuales. **Comentarios del calendario** (`app22.js`): pulsar un día abre una ventana con sus sesiones, sus comentarios, un cuadro para escribir e «Ir al entrenamiento». Escriben el deportista y su entrenador; ambos ven todo y cada uno borra solo los suyos. Los días con comentarios llevan 💬, y 🔔 cuando hay algo nuevo para quien mira (`app24.js`): comentarios del otro sin ver o, para el deportista, un cambio del plan de ese día (al guardar la programación se comparan las huellas `planSig` y se anota en `avisos`). Al abrir el día se marca como visto (`log[fecha].visto`) y el 🔔 desaparece. Se guardan al momento (si ese día tiene cambios de sesión sin guardar, el comentario se escribe sobre la última versión guardada) y se conservan aunque se elimine la última sesión del día.
- **Inicio general** (gestores, `V.general`): tabla semanal de todos (sesiones, similitud, bienestar con z-score, sRPE, km, avisos) y la ficha de cada uno (datos, readiness, evaluación, últimas sesiones). Pulsar un deportista entra en su ficha.
- **Mis deportistas** (gestores, `V.deportistas`): lista de sus deportistas (cuenta, mesociclo, último entreno, «Abrir ›»). Solo el admin ve además «+ Añadir deportista» (cuenta registrada o perfil sin cuenta). Desde v3.01, buscador en lugar de «Usuarios registrados», que solo queda en la pantalla sin perfiles (`app32.js`).
- **Programación**: vista Mesociclos u Objetivos.
  - Mesociclo: distribución de sesiones (descarga en gris, evaluación/autoevaluación, filas opcionales), ejercicios principales (+ resistencia del mesociclo: capacidad/potencia y método) y microciclo (sesiones, bloques, buscador del repositorio, sugerencia de carga por %RM, bloque de autoevaluación).
  - Microciclo automático: al empezar una semana sin microciclo se copia la anterior con lo realizado; manda lo marcado en ejercicios principales.
  - **Bloques complementarios** (`app18.js`): se crean en el microciclo (`micro[w].comp`, identificados por `cid`), se incluyen en uno o varios días (`d.compRefs`) y cada día lleva una copia (`compRef`) que `syncComp()` actualiza en cada cambio, salvo en las sesiones ya registradas, que conservan la versión con la que se hicieron. En el día la copia se ve bloqueada. En Entrenamiento se pueden añadir a una sesión («+ Bloque complementario»); si no estaban en el plan, no restan similitud.
- **Guardado explícito** (`app17.js`): Programación, las sesiones de Entrenamiento y el bienestar ya no se guardan solos. Lo editado queda retenido en `HOLD` (programación = `datos` del perfil; sesiones = fechas de `registros`; bienestar = ids de `bienestar`) y `saveProfile` envía la última versión guardada de esa parte hasta que se pulsa «Guardar» (barras `.savebar`). El resto (valoraciones, ficha, preferencias…) sigue guardándose solo. Con cambios retenidos, cambiar de apartado o de deportista, actualizar, salir o cerrar la página muestra el aviso «Cambios sin guardar» (Guardar y continuar / Descartar / Seguir editando). Los cambios automáticos (microciclo automático) no se retienen.
- **Repertorio**: solo se alimenta desde Programación. Al guardar la programación, si hay ejercicios nuevos (que no estaban en lo último guardado) que no están en el repertorio, se pregunta cuáles añadir. Entrenamiento nunca añade ejercicios al repertorio.
- **Entrenamiento**: registro diario; al entrar se abre el día de hoy (salvo si se llega desde el calendario con otro día). Antes de registrar se pide el bienestar (puntuación, semáforo y recomendación). Al final de la tarjeta de cada sesión, el recuadro **«Al terminar la sesión»** (`app22.js`) reúne RPE, duración y sRPE, la **percepción de fatiga 1–5** con caras (`s.fatiga`) y los **comentarios** (`s.note`). En cada tarea de resistencia con archivo de Garmin aparece **«FC y recuperación»**: gráfica de la FC y tabla por repetición (ver *Fórmulas*). Si los esfuerzos detectados no coinciden con las series registradas, avisa; el entrenador desmarca en «Contar» los que no son repeticiones (`recExcl`). Con una lesión que lo pida, también el **dolor a las 24 h** (0–10), con aviso al deportista en cualquier pantalla (sesiones de los últimos 7 días). Botón **«Plan de la semana en PDF»** (vista de impresión de la semana del día elegido). Avisa si un ejercicio supera en más de un 10 % el volumen o la intensidad planificados. Al registrar desde el plan, si el ejercicio no tiene carga escrita se propone la sugerida. Sesión desde el plan, libre o de otro día del microciclo. Similitud con lo planificado, sRPE, resumen semanal (monotonía y tensión de Foster). Cada tarea de resistencia tiene **RPE y duración** propios (`app26.js`) con su carga sRPE. **Resumen semanal y bienestar** (`app25.js`): plegados; por semana (o mes) con flechas, «Hoy» y 📅; ⓘ explica sRPE, monotonía y tensión.
- **Rendimiento** (`app49.js`, v7.01; antes Evolución `app21.js` y Valoraciones): Fuerza (resumen, por ejercicio, VBT, VALD, tests, registros manuales), Resistencia (VAM, FC y umbrales, entrenamiento), Bienestar, Carga (+ registro de lo realizado). El deportista ve solo lo de Evolución, con el VALD en solo lectura. Todos los apartados aparecen **plegados** y se despliegan al pulsar su título (`collapsify`, estado en `P.ui.secOpen`; igual los ritmos de la VAM en Valoraciones). Pestañas Fuerza y Resistencia; el apartado Tests va al final de ambas cuando hay resultados.
  - **Fuerza**: *RM* (antes «Por ejercicio»; v7.03: solo ejercicios con `rm`, sin «Nuevo ejercicio con velocidad» ni series en «+ Añadir registro»): desde la v6.03 un solo historial (`app48.js`); desde la v6.04 el RM solo sale de tests, %RM, autoevaluación y perfil carga-velocidad. *Registros manuales*: cada registro tiene nombre y al menos un concepto (se pueden añadir, renombrar y eliminar; el último no, se elimina el registro); los valores se añaden por fecha y cada registro muestra su gráfica y tabla. *Registro de lo realizado*: solo la sesión y su similitud (última semana o mes). Se quitaron «Intensidad realizada (%RM)» y «Carga realizada y evaluaciones», y la pestaña «Manual».
  - **Resistencia**: como estaba, más la evolución de la VAM cuando hay al menos 2 pruebas distintas y la **recuperación de la FC** (`app22.js`) entre sesiones que coinciden: mismo tipo, material, trabajo y recuperación (`recKey`; en HIIT, trabajo = `work` o el antiguo `td`, recuperación = `rest` o el antiguo `setRest`); el número de repeticiones y la intensidad pueden cambiar. Solo aparece con al menos 2 sesiones con FC. Gráfica por repetición de la **recuperación en 1′** (FC al empezar a bajar − FC al minuto, en ppm; una línea por sesión; la más reciente, destacada; v7.03: hasta 4 elegidas en «Comparar», `REC_MAX`, `P.ui.recSel`, antes del histórico; solo los esfuerzos que se cuentan) y tabla con esos valores y su media por sesión.
  - **Tests**: resultados de readaptación con LSI. **Visibilidad por test** (`P.testOcultos` = {testId o nombre: true}; por defecto todos visibles): el entrenador lo elige en el panel «Qué ve … en Rendimiento» o en la tarjeta del test de la sesión. Con un test oculto, el deportista no lo ve en Evolución (`testResults` filtrado con `TVIS` durante `V.evolucion`), en la sesión ve el protocolo pero no el resultado ni el LSI, y en «Mi readaptación» el objetivo vinculado muestra si está cumplido, sin el valor.
  - El deportista ve su Rendimiento sin poder editar (`canEdit() = isAdmin() && !ASATH`).
  - **Qué ve el deportista** (`app23.js`): el entrenador tiene un banner plegable «Qué ve <nombre> en Rendimiento» (abierto/cerrado en `P.ui.visOpen`) con interruptores por apartado (Fuerza: evolución por ejercicio, registros manuales —y cada registro—, registro de lo realizado; Resistencia: velocidad y FC, eficiencia, km, comparar sesiones, histórico, VAM, recuperación de la FC) y por test, y plantillas **Todo** (por defecto), **Lo esencial** (oculta registro de lo realizado, eficiencia, comparar sesiones e histórico) y **Nada**. Al entrenador lo oculto le aparece atenuado con «Oculto al deportista»; al deportista se le quita (y la pestaña Fuerza/Resistencia o la propia Evolución si se queda vacía). Es solo presentación: «Descargar mis datos» sigue incluyéndolo todo.
  - **Tests del deportista**: el panel lista los de su lesión (no dada de alta), los asignados a mano (`P.testAsig`, «+ Asignar test» con buscador; se quitan con ✕ o desmarcándolos) y los que ya tienen resultados. Los asignados se sugieren en «+ Test» del microciclo (`suggestedTests`).
- **Valoraciones** (dentro de Rendimiento desde la v7.01): VAM (tabla de ritmos), VBT manual (RM por % o Epley, perfil carga-velocidad con VMT), autoevaluaciones y **FC y umbrales** (`app26.js`): FC máx. (manual o, si no, la máxima registrada en resistencia) y tabla de umbrales con el último de cada tipo y su % de FC máx.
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
- **Lesiones y tests** (`app19.js`, sin pestaña propia): el catálogo está en el Repositorio (Tests y Lesiones; borrador + «Guardar lesión»). En Programación › Objetivos, «+ Asignar lesión» copia al deportista sus fases, objetivos y tests (fase 1 activa); se puede estar en varias fases a la vez y una fase solo se cierra con todos sus objetivos cumplidos. Objetivos sí/no o graduales (meta, medidor; vinculables a un test: lado afectado o LSI, se actualizan solos). Fases, objetivos y tests, también a mano. Los tests se programan en cada sesión del microciclo («+ Test», sugiere los de la fase actual), salen en la sesión de Entrenamiento (el deportista ve protocolo y resultado salvo tests ocultos; solo el entrenador lo introduce) y en Rendimiento › Tests. Cada lesión (`app20.js`) tiene su fecha y una línea de **hitos** y el registro del **dolor con la escala EVA** (0–10). **Plazos biológicos** (`app24.js`: texto, duración, inicio, barra) y «Pedir el dolor a las 24 h». El deportista ve «Mi readaptación» en su Inicio (solo lectura, con los plazos).
- **Clases** (`app20.js`, pestaña **Mis clases** junto a «Mis deportistas», **solo el admin**; se abre aunque no haya perfiles): clases para grupos que no se asignan a ningún deportista, de tipo Sesión A, B, C, D o Libre. Cada clase tiene bloques con ejercicios y su tiempo de ejecución (sin volumen ni intensidad); se calcula el tiempo total. Modo visualización (solo lectura) y modo edición; «Editar» abre una clase concreta. Copiar crea una copia editable. Los cambios van a un borrador y se guardan con «Guardar clase» (o «Guardar todo»); salir con cambios sin guardar avisa.
- **Menú**: Perfiles (antes «Deportistas y usuarios»), Repositorio (ejercicios, tests, lesiones), **Manual de usuario** (`app31.js`: lee `docs/MANUAL.md` y lo muestra con índice; Markdown sencillo: títulos, listas, tablas, negrita, enlaces), Privacidad y mis datos, Vista deportista, Salir y, al final, la **versión** (abre las novedades).
- **Repositorio** (`app32.js`): clasificación (select con «Otro…»), MI/MS/MX (decide la tabla de %PV en `limbOf`; MX usa la de MS; si falta, se deduce del nombre) y planos S/F/T; filtro por clasificación; al añadir un nombre muy parecido a otro (`similarEx`: mismas palabras, uno dentro del otro o 1–2 letras) pide confirmación. **Configuración** (solo admin): renombrar o eliminar los tipos de `tipos` y abrir «Tipos de bloque…».
- **Detalle de cada versión** (de la v3.01 en adelante): en `docs/CAMBIOS.md`.
- **Versiones y novedades** (`app31.js`): `APP_VER` y `NOVEDADES` ({v, ts, items}). **Desde la v5.04, cada versión cambia también `VERSION` en `sw.js`** (y `PRECACHE` si cambian los archivos de `index.html`). Si se publica un cambio dentro de la misma versión (sin subir `APP_VER`), `VERSION` lleva un tercer número (`5.06.1`) para que los dispositivos renueven la copia y salga «Actualizar». Las versiones 1.01–1.13 corresponden a las PR #1–#13; desde la 2.01, **cada cambio sube el segundo número** (2.01 → 2.02) y **un cambio grande con opciones nuevas sube el primero** (→ 3.01). Al publicar: actualizar `APP_VER`, añadir la entrada a `NOVEDADES` (con la hora de publicación) y la fila del registro de cambios. Los gestores ven cada versión de los últimos 30 días en las notificaciones (clave `ver:<versión>`).

### Fórmulas clave

- Bienestar: ((HRV·0,12 + sueño)/2) − (fatiga+estrés+dolor)/3,5; semáforo por z-score frente a 28 días (mín. 7).
- HRV: media 7 días de ln rMSSD frente a media 60 días ± 0,5 DE.
- Readiness: semáforo de bienestar, baja un nivel si el HRV de 7 días está por debajo de lo normal.
- Perfil carga-velocidad: regresión lineal v = a + b·carga (mejor repetición por carga y día); RM = (VMT − a)/b.
- Autoevaluación: 1 rep = 100 %; desde 2 reps, 95 − (reps − 2)·2,5 % (mín. 40 %). RM = carga / %.
- Carga sugerida: si hay un registro VBT del ejercicio **con ese mismo %RM** (p. ej., 60 % = 85 kg a 0,8 m/s), se propone directamente su carga; si no, %RM × RM del día (`rmSeries`, v6.03 en `app48.js`: test, %RM o autoevaluación > perfil carga-velocidad; sin C.E.), redondeada a 2,5 kg.
- Similitud de la sesión (`app32.js`): la **activación** vale 10 % (si hay otros bloques) y cada ejercicio suyo, hecho = 1 o no = 0; el 90 % restante se reparte a partes iguales entre los demás bloques; dentro de un bloque, pesos principal 2, el resto 1. Cada ejercicio: **1** si coinciden volumen (series × reps, por series si las hay, sin las quitadas) y carga (en resistencia, distancia, tiempo y velocidad); **0,5** si alguna difiere ≤ 10 %; **0** si alguna difiere > 10 %, no se hizo o se cambió por otro. Un ejercicio **de más** (que no sustituye a uno planificado que falta en ese bloque) resta lo que vale un principal en su bloque (sin activación). Mínimo 0 %.
- Similitud semanal (`weekStats`): media de las sesiones planificadas hasta hoy: hecha en su día = su similitud; cambiada de día = la mitad; no realizada o sin registrar (días pasados) = 0.
- Aviso de riesgo: más de +10 % en volumen o intensidad (sin cambios).
- Forma/fatiga (v6.01): media exponencial de la carga sRPE diaria, k = 1 − e^(−1/42) y 1 − e^(−1/7); estado = forma − fatiga. VALD: cambio real si |Δ| > 1,96·√(DE₁²/n₁ + DE₂²/n₂).
- LSI (índice de simetría) = lado afectado / lado sano × 100 (sin lado indicado: menor / mayor × 100). Objetivo gradual: % = valor / meta (si en el test es mejor un valor menor, meta / valor).
- FC y recuperación (`hrRecovery`): se quitan las caídas imposibles del sensor (≥ 15 ppm en ≤ 4 s que se recuperan en ≤ 30 s) y se suaviza con media móvil de ±5 s. Esfuerzos: picos y valles con histéresis de 20 ppm (las bajadas pequeñas dentro del trabajo no cortan la repetición) y FC máx. ≥ máx. de la sesión − 25. **Inicio de la bajada**: mayor caída en 30 s cerca de lo alto del esfuerzo y, desde ahí, hacia atrás mientras 10 s antes la FC sea ≥ 2 ppm más alta; el punto más alto de esos 10 s. FC a 1′ y 3′ desde ese punto (se omiten si la FC vuelve a subir antes o se acaba el registro). **Recuperación en 1′** = FC al empezar a bajar − FC a 1′. Tiempo hasta 130 ppm: hasta el primer punto ≤ 130. Se comparan los esfuerzos detectados con las series registradas (HIIT: series; intervalos: reps × series; continuo: 1) solo para avisar.
- Reps posibles (C.E.): inversa de la autoevaluación, `aeReps(%RM)` (60 % → 16 reps).
- %PV → repeticiones hechas (`pvReps`): tabla de pérdida de velocidad por miembro (inferior: 45 % → al fallo, 40 % → 10(12) / 8(8) / 6(6), 30 % → 8(12) / 8(10) / 6(8) / 4(6), ≤ 20 % → 6(12) / 6(10) / 4(8) / 3(6) / 2(4); superior: ≥ 60 % → al fallo, 55 % → 8(8) / 6(6), 45–50 % → 10(12) / 8(10) / 4(4), 40 % → 8(12) / 6(8), 30 % → 6(10) / 4(6), ≤ 25 % → 6(12) / 4(8) / 3(6) / 2(4)). Para unas posibles dadas se interpola por %PV y, entre posibles que no están en la tabla, la proporción hechas/posibles; se redondea.
- Recomendación de bienestar: verde, entrenar según lo planificado; amarillo, mantener la intensidad y reducir el volumen; rojo, sesión suave/regenerativa o descanso.

## Seguridad

- **RLS** en todas las tablas; nunca confiar en el frontend para permisos.
- **Contraseñas**: mínimo 8 caracteres en el formulario (alta y cambio; `app13.js`). El mínimo del servidor se fija en Supabase › Authentication. La protección contra contraseñas filtradas (HaveIBeenPwned) solo existe desde el plan Pro de Supabase; el proyecto está en el gratuito, así que sigue desactivada.
- **Enlaces**: los de vídeo solo se aceptan y muestran si son `http(s)` (`safeUrl()` en `app13.js`, que envuelve `videoModal`, `repoInsert` y la edición en línea). Todo texto de usuario pasa por `esc()`.
- **CSP** en `<meta http-equiv="Content-Security-Policy">` (`index.html`): solo scripts propios y de jsDelivr, conexiones a Supabase, marcos de YouTube (nocookie) y Vimeo, estilos y fuentes de Google Fonts. Si se añade un servicio externo, hay que añadirlo a la CSP o el navegador lo bloqueará. No se permiten scripts en línea (`<script>…</script>` ni `onclick=`).
- **SRI**: para actualizar supabase-js, calcular el hash del archivo exacto (`curl -s URL | openssl dgst -sha256 -binary | openssl base64 -A`) y cambiar versión y `integrity` a la vez. Si el hash no coincide, la librería no carga y la app muestra un aviso.
- **Nombres internos**: las claves `forja.*` (localStorage, ajustes de Postgres como `forja.papelera`) conservan el nombre antiguo a propósito, para no perder preferencias ni romper funciones; lo visible dice ASCENDR.
- **Datos de salud**: no incluir datos personales en el código ni en el repositorio (es público).

## Pruebas

Se prueban en navegador sin conexión (Playwright + Chrome) con un **simulador de Supabase** (`mock.js`, base de datos en memoria con RLS simplificada, `rpc('cambiar_rol')`, `rpc('restaurar_perfil')`, papelera, auditoría y consentimientos). La web se sirve por HTTP local (para que la CSP se aplique como en producción) y sin el atributo `integrity`, porque el simulador sustituye a la librería. Los cambios de SQL se ensayan en Supabase dentro de una transacción que se deshace al final. Están en `pruebas/` (55 archivos `tNN.py`, `bash pruebas/ejecutar.sh [tNN…]`, datos inventados en `pruebas/datos/`; ver su README). Si un cambio es intencionado, se actualiza la prueba con el motivo en el texto.

Antes de proponer un cambio:
1. `node --check` sobre todos los JS concatenados en el orden de carga.
2. Prueba nueva en `pruebas/` y `bash pruebas/ejecutar.sh` (regresión).
3. Tras fusionar, clonar `main` y comparar con lo probado.

## Pendientes conocidos

- Auditoría 2026-12-08: ver el estado de cada punto en `docs/AUDITORIA-2026-12-08.md`.
- Con el tiempo, refactorizar los envoltorios de app10–12 dentro de sus módulos originales.

## Registro de cambios

En `docs/CAMBIOS.md` (al final). Cada cambio añade allí su fila y el detalle técnico de su versión.
