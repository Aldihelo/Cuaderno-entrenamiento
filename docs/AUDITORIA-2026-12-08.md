# Auditoría de ciberseguridad · Forja · 8 de diciembre de 2026

Alcance: código del repositorio (rama `main` + cambios de esta PR), configuración de Supabase (tablas, RLS, funciones, disparadores, permisos) y despliegue en GitHub Pages. Método: revisión de políticas y funciones SQL, avisos del asesor de seguridad de Supabase, revisión del código en busca de XSS, secretos y escalada de privilegios, y pruebas con cuentas de cada rol en el simulador.

## Estado (actualizado el 8-dic-2026)

Aprobadas todas el 8-dic-2026. Código publicado (PR #2). SQL de `supabase/migrations/` **aplicado** en Supabase el 8-dic-2026; el asesor de seguridad solo mantiene el aviso de contraseñas filtradas (punto 6, plan Pro).

| # | Estado |
|---|---|
| 1 | Pendiente: lo comprueba el administrador en el panel de Supabase |
| 2 | Hecho (`20261208_01`): enlace solo con correo confirmado y enlace al confirmar |
| 3 | Hecho en el código (`app13.js`): `safeUrl()` al guardar, al editar y al mostrar |
| 4 | Hecho: supabase-js 2.120.0 fijo con `integrity` (sha256) y `crossorigin` |
| 5 | Hecho: CSP por `<meta>` y `referrer` estricto |
| 6 | Formulario: mínimo 8. Panel de Supabase: subir el mínimo a 8 (pendiente). Protección de contraseñas filtradas: **solo en el plan Pro** de Supabase |
| 7 | Hecho (`20261208_01`): sin privilegios para `anon`; sin TRUNCATE/TRIGGER/REFERENCES para `authenticated` |
| 8 | Hecho (`20261208_02` + interfaz): papelera 30 días y registro de actividad 1 año |
| 9 | Hecho: aviso antes de copiar |
| 10 | Aceptado, sin cambios |
| 11 | Hecho (código + `20261208_03`): política de privacidad (`docs/PRIVACIDAD.md`), consentimiento al registrarse o al entrar, descarga de datos. Revisión legal recomendada |


## Resumen

| # | Hallazgo | Riesgo | Esfuerzo |
|---|---|---|---|
| 1 | Comprobar que «Confirm email» está activado en Supabase Auth | Alto si está desactivado | 1 min (ajuste) |
| 2 | El perfil se enlaza con cuentas aún no confirmadas | Medio | Bajo (SQL) |
| 3 | El enlace del vídeo admite `javascript:` (XSS almacenado) | Medio | Bajo (código) |
| 4 | supabase-js sin versión fija ni comprobación de integridad (SRI) | Medio | Bajo (código) |
| 5 | Sin Content-Security-Policy | Medio-bajo | Bajo (código) |
| 6 | Contraseñas: mínimo 6 caracteres y sin protección de contraseñas filtradas | Medio-bajo | 2 min (ajuste) |
| 7 | El rol anónimo conserva privilegios sobre las tablas | Bajo | Bajo (SQL) |
| 8 | Sin registro de auditoría ni papelera al borrar perfiles | Bajo | Medio |
| 9 | Copias de seguridad en texto plano por el portapapeles | Bajo | Información |
| 10 | El aviso de correo duplicado revela si un correo tiene cuenta | Bajo (aceptado) | Información |
| 11 | Protección de datos (RGPD): datos de salud | Cumplimiento | Medio |

## Lo que está bien

- **RLS activado en las 6 tablas** (`usuarios`, `deportistas`, `registros`, `bienestar`, `garmin`, `ejercicios`).
- Un deportista solo puede leer y escribir **su** perfil, sus registros, su bienestar y sus archivos de Garmin. No puede modificar la programación (`deportistas.datos`) ni su rol. Comprobado con cuentas de prueba.
- **Roles**: solo el administrador puede cambiar roles (política de `usuarios` + `cambiar_rol` con comprobación interna; ningún administrador puede ser degradado). Un entrenador que llama directamente a la función recibe «Solo el administrador puede cambiar roles».
- Correo de usuario **único** (índice sin distinguir mayúsculas) y aviso al registrarse.
- **Sin secretos en el repositorio**: solo la clave publicable de Supabase, que es pública por diseño.
- **Escapado de HTML** consistente (`esc()`) en vistas, modales y confirmaciones, incluido el texto que escriben los deportistas.
- Funciones con `SECURITY DEFINER` con `search_path` fijado, y en un esquema no expuesto por la API (`privado`).
- Datos alojados en la **UE** (Supabase `eu-west-3`, París). HTTPS en GitHub Pages y en Supabase.
- La sesión la gestiona Supabase Auth (tokens de corta duración con renovación).

## Detalle y recomendaciones

### 1. Confirmación de correo (verificar)
Si «Confirm email» estuviera **desactivado**, cualquiera podría registrarse con el correo de un deportista antes que él y entrar a ver sus datos, porque el perfil se enlaza por correo.
**Recomendación**: en Supabase › Authentication › Sign In / Providers › Email, comprobar que «Confirm email» está **activado**. No puedo leer ese ajuste desde aquí.

### 2. Enlace con cuentas sin confirmar
Los disparadores `nuevo_usuario` y `enlazar_deportista` enlazan el perfil en cuanto existe una cuenta con ese correo, aunque **no esté confirmada**. Con la confirmación activada, un tercero no puede entrar, pero sí «ocupar» el correo: el deportista real ya no podría registrarse.
**Recomendación**: enlazar solo cuentas con `email_confirmed_at` y volver a enlazar al confirmar (disparador sobre la actualización de `auth.users`). Cambio de SQL pequeño; lo propondría en una PR aparte.

### 3. XSS en el enlace del vídeo
En el repositorio, si la URL no es de YouTube ni de Vimeo, se muestra como enlace sin filtrar el esquema. Un entrenador (o una cuenta de entrenador robada) podría guardar `javascript:…` y ejecutar código en la sesión del deportista que pulse el enlace.
**Recomendación**: aceptar solo `http://` y `https://` al guardar y al mostrar (en `app10.js`: `repoInsert`, la edición en línea y `videoModal`).

### 4. Librería de Supabase sin versión fija
`index.html` carga `@supabase/supabase-js@2` (la última 2.x) desde jsDelivr sin `integrity`. Si la CDN o el paquete se vieran comprometidos, el código malicioso tendría acceso a la sesión.
**Recomendación**: fijar la versión exacta (por ejemplo `@2.x.y`) con `integrity` + `crossorigin`, o copiar el archivo al repositorio.

### 5. Content-Security-Policy
GitHub Pages no permite cabeceras propias, pero se puede usar `<meta http-equiv="Content-Security-Policy">`.
**Recomendación**: `default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; connect-src https://lqmknuqfcrncwlhpevbf.supabase.co wss://lqmknuqfcrncwlhpevbf.supabase.co; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; img-src 'self' data:`. Requiere probar que nada se rompe.

### 6. Contraseñas
El asesor de Supabase avisa: «Leaked password protection» desactivado. El mínimo actual es de 6 caracteres.
**Recomendación**: activar la protección de contraseñas filtradas (HaveIBeenPwned) y subir el mínimo a 8 en Authentication › Policies, y ajustar `minlength` en la pantalla de acceso.

### 7. Privilegios del rol anónimo
`anon` conserva los privilegios por defecto (SELECT, INSERT, UPDATE, DELETE, TRUNCATE…) sobre las tablas. Hoy RLS lo bloquea todo para anónimos y la API no expone TRUNCATE, pero es mejor no depender de una sola barrera.
**Recomendación**: `revoke all on all tables in schema public from anon;`. La app no usa acceso anónimo.

### 8. Trazabilidad
Gestores y entrenadores pueden eliminar perfiles completos sin papelera, y no queda registro de quién cambió qué.
**Recomendación** (opcional): papelera de perfiles (borrado lógico 30 días) y una tabla de auditoría (quién, qué, cuándo) para cambios de rol y borrados.

### 9. Copias de seguridad
«Copia» pone todo el perfil (incluidos datos de salud) en el portapapeles en texto plano.
**Recomendación**: aviso al copiar y guardar las copias en un lugar seguro.

### 10. Enumeración de cuentas
El aviso «Ese correo ya tiene cuenta» permite saber si un correo está registrado. Es lo que pediste (evitar cuentas duplicadas) y el riesgo es bajo. Supabase limita los intentos.

### 11. Protección de datos
Forja guarda **datos de salud** (lesiones, bienestar, HRV, dolor), que en el RGPD son una categoría especial.
**Recomendación**: informar a los deportistas y recoger su **consentimiento explícito**, con un texto de privacidad (qué se guarda, para qué, quién lo ve, cuánto tiempo y cómo pedir el borrado). Añadir un procedimiento para exportar y borrar los datos de un deportista que lo solicite. Esto no es asesoramiento legal.

## Avisos del asesor de Supabase (8-dic-2026)

- `auth_leaked_password_protection`: desactivado → punto 6.
- `authenticated_security_definer_function_executable` sobre `cambiar_rol`: **resuelto** (la función pasó a SECURITY INVOKER).
