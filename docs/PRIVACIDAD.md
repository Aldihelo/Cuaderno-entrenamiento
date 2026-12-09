# Política de privacidad · ASCENDR (versión 2026-12-09)

Este es el texto que ve cada usuario en la app (al crear la cuenta, al entrar por primera vez tras un cambio de versión y en Menú › Privacidad y mis datos). Si se cambia, hay que subir `PRIV_VER` en `js/app13.js` para que todos vuelvan a aceptarlo.

> Nota para el responsable: este texto es una base razonable, no asesoramiento legal. Conviene que lo revise alguien con formación en protección de datos y, si quieres, añadir tu nombre y un correo de contacto en el apartado «Responsable» (en `privText()` de `js/app13.js`).

- **Responsable.** El entrenador que gestiona ASCENDR (administrador de la aplicación). Puedes contactar con él directamente para cualquier cuestión sobre tus datos.
- **Qué datos guardamos.** Tu cuenta (nombre y correo); los datos de tu perfil (mes y año de nacimiento, estatura, peso, deporte, experiencia, lesiones y otras notas); tu programación y los entrenamientos que registras; la readaptación de tus lesiones (fechas e hitos, dolor, fases, objetivos y resultados de los tests); tu bienestar (fatiga, sueño, estrés, dolor, HRV, esfuerzo percibido) y las actividades que importes de Garmin.
- **Para qué.** Solo para planificar tu entrenamiento y hacer su seguimiento. No se usan para publicidad ni se venden.
- **Base legal.** Tu consentimiento explícito, también para los datos de salud (art. 6.1.a y 9.2.a del RGPD). Puedes retirarlo cuando quieras pidiendo a tu entrenador que elimine tu perfil.
- **Quién los ve.** Tú, tu entrenador y el administrador. Se guardan en Supabase, con servidores en la Unión Europea (París), que actúa como encargado del tratamiento. La web se sirve desde GitHub Pages, que no guarda tus datos.
- **Cuánto tiempo.** Mientras entrenes con nosotros. Si se elimina tu perfil, queda 30 días en una papelera (por si fue un error) y después se borra definitivamente. El registro de actividad (altas, bajas y cambios de rol) se guarda un año.
- **Tus derechos.** Acceso, rectificación, supresión, oposición, limitación y portabilidad. Puedes descargar tus datos desde Menú › Privacidad y mis datos. Para corregir o borrar, pídeselo a tu entrenador. Si crees que no se respetan tus derechos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).
- **Seguridad.** Conexión cifrada, acceso con contraseña y permisos por rol: cada deportista solo ve sus propios datos.

## Procedimientos para el responsable

- **Acceso / portabilidad**: el deportista lo descarga él mismo (Menú › Privacidad y mis datos › Descargar mis datos). El entrenador también puede descargar los datos de un deportista desde el mismo menú.
- **Rectificación**: el entrenador corrige los datos del perfil en la app.
- **Supresión**: Deportistas y usuarios › Eliminar (queda 30 días en la papelera; para borrarlo ya, «Eliminar definitivamente» en la papelera). Para borrar también la **cuenta** de acceso: Supabase › Authentication › Users › eliminar el usuario.
- **Registro de consentimientos**: tabla `consentimientos` (usuario, versión, fecha).
