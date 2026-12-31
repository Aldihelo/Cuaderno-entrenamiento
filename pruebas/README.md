# Pruebas automáticas

Cada `tNN.py` abre la app en un navegador simulado (Playwright, en ordenador y en móvil), hace lo que haría una persona (pulsar, rellenar, importar archivos) y comprueba el resultado. Cada comprobación imprime `OK` o `FALLA`.

- **Sin datos reales.** Supabase se sustituye por `mock.js`, una base de datos en memoria. Los datos de `datos/` son inventados:
  - archivos de VALD creados con `datos/generar_vald.py` (las curvas en bruto se generan solas al ejecutar y no se suben);
  - actividades `.tcx` y CSV del encoder;
  - el repositorio de lesiones y tests (`datos/repositorio/`).

  No añadas aquí archivos de ningún deportista.
- **Ejecutar:** `bash pruebas/ejecutar.sh` ejecuta todas; `bash pruebas/ejecutar.sh t84 t86` ejecuta solo esas. Hace falta Python 3 con Playwright: `pip install playwright` y después `playwright install chromium`. La app se sirve desde una copia temporal en `http://localhost:8765` (otro puerto con `PUERTO=…`; las pruebas lo reciben como `ASCENDR_URL`). Corren **3 a la vez** (`PARALELO=…` para cambiarlo; `PARALELO=1`, en serie) y los resultados salen en orden. No lances dos `ejecutar.sh` a la vez con el mismo puerto. Los registros y las capturas van a `pruebas/salida/`, que no se sube al repositorio.
- **Comunes:**
  - `mobh.py`: arranque del navegador, alta de usuarios y datos de partida;
  - `rutas.py`: carpetas;
  - `mock.js`: Supabase de mentira, con la tabla `vald_curvas` incluida.
- **Al cambiar algo a propósito**, actualiza la prueba que lo comprueba y explica el motivo en el texto de la comprobación (p. ej., «desde la v5.07…»). Si una prueba falla sin que se haya cambiado nada a propósito, es un fallo de la app.
