## 4. Fisioterapia
Todo el apartado de Fisioterapia se ve en **azul verdoso**, el color de su tarjeta en la pantalla de inicio (Entrenamiento sigue en dorado), para que se distinga de un vistazo en qué apartado estás. Desde la v5.06 también el logo de la cabecera y el icono de la pestaña del navegador.

### Quién la ve
- **Fisioterapeuta**: solo la fisioterapia de sus pacientes (no ve el entrenamiento). Su **Repositorio** está en el **Menú**, con Ejercicios, Tests y Lesiones de su biblioteca, que puede crear y editar (sin Configuración, que es del administrador). Sin pacientes, ve «Mis pacientes» vacío con «+ Nuevo paciente»; el administrador también puede asignarle pacientes desde Perfiles.
- **Readaptador** y **administrador**: la **pantalla de inicio** con las tarjetas **Entrenamiento** y **Fisioterapia**; se abre el último apartado elegido y el botón de la casa, junto a la campana, vuelve a ella (ver 3, «Pantalla de inicio»).
- **Paciente con cuenta**: «Mis ejercicios». Si además tiene perfil de entrenamiento (con la ficha sin enlazar), entra en el último apartado que usó (la primera vez, en su entrenamiento) y cambia con el selector **«Mi entrenamiento | Mis ejercicios»** de arriba; no tiene pantalla de inicio, botón de la casa ni repositorio (v5.11).
- **Paciente sin cuenta**: entra con el **enlace** que le comparte su fisioterapeuta, sin registrarse.

### Mis pacientes
Lista con la lesión y el diagnóstico, el último tratamiento, el último dolor (EVA) y las sesiones que ha completado en 7 días («sin ver» si hay nuevas). **«+ Nuevo paciente»** pide el nombre, el correo (opcional, para que pueda tener cuenta) y confirmar su **consentimiento informado** (obligatorio). Pulsa un paciente para abrir su ficha.

### Ficha del paciente
- **Resumen**: nombre y correo, **avisos** (cuando complete cada sesión, cuando complete todas o sin avisos), diagnóstico, próximos días del calendario, últimas valoraciones y evolución del dolor.
- **Anamnesis**: apartados habituales (motivo de consulta, historia actual, dolor, factores que agravan y alivian, 24 h, antecedentes, medicación, pruebas, banderas rojas y amarillas, actividad, objetivos). **«+ Apartado»** añade uno, ✕ lo quita, ↑↓ lo ordena y «Recuperar apartados habituales» repone los que faltan. Arriba, la **lesión del repositorio** y el lado, con sus test recomendados.
- **Valoración**: habilita los bloques que uses con ese paciente (**ROM**, **test ortopédicos**, **test funcionales**, **escala de Daniels**, **dinamometría** y **ejercicio**). Cada bloque admite **varias mediciones con su fecha** («+ Medición»; «Repetir» copia una medición a hoy para volver a medirla). Los test salen del repositorio (con su criterio de positivo).
- **Diagnóstico**: fecha y texto libre. Debajo, **Diagnóstico diferencial**: elige la lesión que sospechas (sale la de la Anamnesis) y verás con cuáles se puede confundir, sus claves y los test que las diferencian; marca los test y pulsa **«Añadir los test marcados a la Valoración»** (los ortopédicos van a Test ortopédicos y los funcionales a Test funcionales, con fecha de hoy).
- **Objetivos y tratamiento**:
  - **Calendario**: pulsa un día y anota sus **objetivos** (márcalos al cumplirlos), el **tratamiento pasivo**, las sesiones de **terapia activa** de ese día, el **dolor (EVA)** y el **estado del paciente**. «Copiar el día a otra fecha» lo repite.
  - **Terapia activa**: sesiones de ejercicios como en el microciclo (ejercicio del repositorio, series, repeticiones, carga, tiempo, descanso e indicaciones; ↑↓ para ordenar). Marca **«Compartida»** las que debe ver el paciente. **«Compartir»** crea su **enlace** (cópialo y envíaselo); vale hasta que pulses **«Revocar enlace»**.
  - **Dosis**, por paciente: **Sencilla** (series, repeticiones, carga, tiempo, descanso e indicaciones) o **Completa (como el entrenador)**, que añade la **intensidad** (%RM o VMP), el **%PV** y el **C.E.** calculado, con casillas para **poner o quitar columnas** y un **«+»** junto a cada ejercicio para su **variante, lado y tipo de contracción**. El paciente lo ve todo en la columna «Pauta».
  - **Seguimiento**: las sesiones que el paciente ha completado (ejercicios hechos, dolor y comentario). «Marcar como revisadas» quita el aviso.
- **Evolución**: compara la primera y la última medición de cada prueba (mismo movimiento, posición y lado) con su cambio y gráfica, los resultados de los test ortopédicos y el **estado del paciente** y el dolor con cada tratamiento.
- Todo se **guarda solo** al cambiarlo (verás «Guardando…» y «Guardado»).

### Paciente que también entrena (desde la v5.02)
Una persona puede estar en Fisioterapia y en Entrenamiento **sin duplicar sus datos**: su ficha de paciente y su perfil de entrenamiento quedan enlazados y comparten nombre, correo y cuenta (si se cambia el nombre o el correo en una, cambia en la otra).
- **Desde la ficha del paciente** (Resumen): **«Añadir a Entrenamiento»** pregunta quién será su entrenador: **«Yo»** (si eres readaptador o administrador), **«Que el administrador le asigne uno»** (le llega un aviso en la campana; mientras tanto el perfil queda a su nombre) o **«Elegir de la lista»** (entrenadores, readaptadores y administrador). Si ya tenía perfil de entrenamiento con su correo o su cuenta, se enlaza ese, sin cambiarle el entrenador.
- **Desde el Resumen del deportista** (entrenador): la tarjeta **Fisioterapia** tiene **«Añadir a Fisioterapia»**, que pregunta su fisioterapeuta (**«Yo»** si eres readaptador o administrador, o uno de la lista). El fisioterapeuta verá un aviso para **registrar el consentimiento informado** del paciente.
- **Qué ve el entrenador**: solo lo que el fisioterapeuta marque en **«Compartir con el entrenador»** (en el Resumen del paciente): diagnóstico, lesión y lado, dolor (EVA) de cada día, resultados de los test de la valoración, objetivos del calendario e **indicaciones para el entrenador** (texto libre). La anamnesis y el resto de la historia clínica nunca se comparten. Aparece en la tarjeta **Fisioterapia** del Resumen del deportista.
- **Qué ve el fisioterapeuta**: la tarjeta **Entrenamiento** del Resumen del paciente, con su entrenador, las sesiones y la carga (RPE × minutos) de las cuatro últimas semanas y el último registro de bienestar. Si también lleva su entrenamiento, **«Abrir en Entrenamiento»** (y, desde allí, «Abrir en Fisioterapia») cambia de apartado.
- **Si fisio y entrenador son personas distintas**: las sesiones de terapia activa que el fisio marque como «Compartida» le salen al deportista **dentro de su Entrenamiento**, el día que tengan en el calendario de fisioterapia (o en su fecha; las que no tienen día, en el de hoy), y el día lleva la marca **«Terapia»** en el calendario. Las completa ahí y le llega al fisio como siempre. El **entrenador** también las ve (solo lectura) y el **fisio** ve en la tarjeta Entrenamiento **lo que tiene programado los próximos 7 días**. Esta persona ya no tiene pantalla de inicio ni «Mis ejercicios»: entra directa a su entrenamiento.
- **Si lo lleva un solo profesional** (tú o un readaptador en las dos partes): no hay terapia activa ni seguimiento; en «Objetivos y tratamiento» aparece **«Programar en Entrenamiento»** y los ejercicios de fisio van en el microciclo. Tampoco aparece «Compartir con el entrenador».

### Datos del paciente y nº de historia (desde la v5.03)
En el **Resumen** de cada paciente, «Datos del paciente» recoge **nombre**, **apellidos**, **fecha de nacimiento** (con la edad), **sexo**, **DNI o NIE** (avisa si la letra no cuadra), **teléfono**, **correo**, **profesión o actividad laboral**, **deporte** y **nivel**. Cada paciente tiene un **número de historia clínica** (HC-00001, HC-00002…) que la app pone sola, no se puede cambiar y sale junto a su nombre. Al crear un paciente se piden nombre y apellidos por separado. Si también entrena, su mes de nacimiento y su deporte del perfil de entrenamiento se pueden **copiar a la ficha** con un botón. Su entrenador nunca ve estos datos.

### Vista paciente (desde la v5.03)
Dentro de la ficha de un paciente, el botón **«Vista paciente»** de la cabecera muestra la app como la ve él: «Mis ejercicios» o, si también entrena, cómo le salen las sesiones dentro de su entrenamiento. Puedes marcar casillas para probar, pero **no se guarda nada**. «Salir de la vista» (o cambiar de pestaña) vuelve a la ficha.

### Para el paciente: Mis ejercicios
Ves las sesiones que te ha compartido tu fisioterapeuta. Marca cada ejercicio hecho (y, si quieres, las series y repeticiones), anota el dolor al terminar y un comentario, y pulsa **«Completar sesión»**: a tu fisioterapeuta le llega un aviso. Con el enlace no hace falta registrarse; si te creas una cuenta con el correo que tiene tu fisioterapeuta, verás tus ejercicios al entrar.

---

## 5. Preguntas frecuentes

- **El deportista no ve su plan**: comprueba en Perfiles que su perfil tiene su correo y aparece «Enlazada». Si pone «Sin cuenta», puede que aún no haya confirmado su correo (el enlace del correo de alta).
- **He borrado un perfil por error**: Perfiles › Papelera › Restaurar (durante 30 días).
- **Un deportista ya no entrena conmigo, pero quiero conservar sus datos**: archívalo (Perfiles o Mis deportistas › Archivar).
- **Un deportista quiere que borremos sus datos**: Eliminar su perfil y, en la papelera, «Eliminar definitivamente». Si además quiere borrar su cuenta de acceso: Perfiles › «Eliminar cuenta».
- **No veo lo que acaba de registrar un deportista**: espera un momento (los datos se refrescan solos cada minuto) o recarga la página.
- **¿Se guarda solo?** La programación, las sesiones y el bienestar se guardan con su botón «Guardar» (la barra se pone dorada mientras hay cambios sin guardar). Lo demás (valoraciones, ficha del deportista…) se guarda solo; si algo falla, aparece un aviso abajo.
- **¿Funciona sin conexión?** Sí, en un dispositivo donde ya se haya entrado con conexión: se ve la última copia y lo que se guarde se envía al volver la conexión. Si alguien cambió lo mismo mientras tanto, la app pregunta qué versión prevalece; si los cambios no se tocan, se guardan todos.
- **No veo la versión nueva.** Espera unos segundos con la app abierta y pulsa «Actualizar» en el aviso; o ciérrala y vuelve a abrirla. Puedes ver la versión al final del menú. No hace falta borrar los datos del sitio (podrías perder lo registrado sin conexión).
- **Deshacer**: botón **↶** (o Ctrl+Z) para el último cambio de programación.
