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
- **Cada cambio actualiza este archivo** (estructura), **`docs/FUNCIONAMIENTO.md`** (funcionamiento por apartado), **`docs/CAMBIOS.md`** (detalle técnico de la versión y fila del registro de cambios) y, si afecta al uso, el manual: `docs/MANUAL.md` (1. Acceso y 2. Deportista), `docs/MANUAL_2_entrenador.md` (3) y `docs/MANUAL_3_fisioterapia.md` (4 y 5), que la app une en orden (`MANUAL_PARTES`, `app31.js`). **Cada archivo de documentación < 64 KB** (así se sube por referencia): si uno se acerca, se divide en vez de recortar texto. El detalle de v3.01–v5.x está en `docs/CAMBIOS_v3-v5.md`.
- **Versiones**: un cambio sube el segundo número (7.03 → 7.04); uno grande, la serie (8.01); una revisión pequeña solo el tercero en `sw.js` (7.03.1), y la app sigue mostrando `APP_VER`.
- **Pruebas según el tamaño del cambio** (para no esperar a la batería completa en cada ajuste): en una revisión pequeña se pasan solo las pruebas afectadas (`grep -l` de las acciones, selectores o textos tocados en `pruebas/t*.py`) más `t70` (versiones); en un cambio de versión o que toque piezas comunes (`render`, `AFTER`, `app01–09`, `mock.js`), la batería completa, que corre en paralelo (`PARALELO`, por defecto 3).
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
                      usuario en el menú (une las 3 partes del manual, MANUAL_PARTES), «Crear mi entrenamiento» también para entrenadores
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
docs/                 MANUAL.md + MANUAL_2_entrenador.md + MANUAL_3_fisioterapia.md (manual en 3 partes), FUNCIONAMIENTO.md,
                      CAMBIOS.md (v6.01 en adelante y registro de cambios), CAMBIOS_v3-v5.md, PRIVACIDAD.md, auditorías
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

Está en **`docs/FUNCIONAMIENTO.md`** (separado en la v7.03.2 para que cada archivo quede por debajo de 64 KB). Léelo antes de tocar un apartado y actualízalo con cada cambio de funcionamiento.

## Seguridad

- **RLS** en todas las tablas; nunca confiar en el frontend para permisos.
- **Contraseñas**: mínimo 8 caracteres en el formulario (alta y cambio; `app13.js`). El mínimo del servidor se fija en Supabase › Authentication. La protección contra contraseñas filtradas (HaveIBeenPwned) solo existe desde el plan Pro de Supabase; el proyecto está en el gratuito, así que sigue desactivada.
- **Enlaces**: los de vídeo solo se aceptan y muestran si son `http(s)` (`safeUrl()` en `app13.js`, que envuelve `videoModal`, `repoInsert` y la edición en línea). Todo texto de usuario pasa por `esc()`.
- **CSP** en `<meta http-equiv="Content-Security-Policy">` (`index.html`): solo scripts propios y de jsDelivr, conexiones a Supabase, marcos de YouTube (nocookie) y Vimeo, estilos y fuentes de Google Fonts. Si se añade un servicio externo, hay que añadirlo a la CSP o el navegador lo bloqueará. No se permiten scripts en línea (`<script>…</script>` ni `onclick=`).
- **SRI**: para actualizar supabase-js, calcular el hash del archivo exacto (`curl -s URL | openssl dgst -sha256 -binary | openssl base64 -A`) y cambiar versión y `integrity` a la vez. Si el hash no coincide, la librería no carga y la app muestra un aviso.
- **Nombres internos**: las claves `forja.*` (localStorage, ajustes de Postgres como `forja.papelera`) conservan el nombre antiguo a propósito, para no perder preferencias ni romper funciones; lo visible dice ASCENDR.
- **Datos de salud**: no incluir datos personales en el código ni en el repositorio (es público).

## Pruebas

Se prueban en navegador sin conexión (Playwright + Chrome) con un **simulador de Supabase** (`mock.js`, base de datos en memoria con RLS simplificada, `rpc('cambiar_rol')`, `rpc('restaurar_perfil')`, papelera, auditoría y consentimientos). La web se sirve por HTTP local (para que la CSP se aplique como en producción) y sin el atributo `integrity`, porque el simulador sustituye a la librería. Los cambios de SQL se ensayan en Supabase dentro de una transacción que se deshace al final. Están en `pruebas/` (56 archivos `tNN.py`, `bash pruebas/ejecutar.sh [tNN…]`, datos inventados en `pruebas/datos/`; ver su README). `ejecutar.sh` sirve la web una vez y lanza varias pruebas a la vez (`PARALELO=3` por defecto, `PARALELO=1` en serie; `PUERTO`, por defecto 8765, llega a las pruebas como `ASCENDR_URL`); los resultados salen en orden. No se pueden lanzar dos `ejecutar.sh` a la vez con el mismo puerto. Si un cambio es intencionado, se actualiza la prueba con el motivo en el texto.

Antes de proponer un cambio:
1. `node --check` sobre todos los JS concatenados en el orden de carga.
2. Prueba nueva en `pruebas/` y `bash pruebas/ejecutar.sh` (regresión completa o solo las afectadas, según la regla de «Rol y reglas de trabajo»).
3. Tras fusionar, clonar `main` y comparar con lo probado.

## Pendientes conocidos

- Auditoría 2026-12-08: ver el estado de cada punto en `docs/AUDITORIA-2026-12-08.md`.
- Con el tiempo, refactorizar los envoltorios de app10–12 dentro de sus módulos originales.

## Registro de cambios

En `docs/CAMBIOS.md` (al final). Cada cambio añade allí su fila y el detalle técnico de su versión.
