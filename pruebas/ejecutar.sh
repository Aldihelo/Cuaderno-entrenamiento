#!/bin/bash
# Pruebas automáticas de ASCENDR (navegador simulado con Playwright y un Supabase de mentira, mock.js).
# Uso: bash pruebas/ejecutar.sh            → todas
#      bash pruebas/ejecutar.sh t84 t86    → solo esas
# Necesita Python 3 con «playwright» (pip install playwright && playwright install chromium).
# Variables opcionales: CHROME (ruta de otro navegador), SALIDA (carpeta de capturas y registros),
#   PUERTO (por defecto 8765; llega a las pruebas como ASCENDR_URL) y PARALELO (pruebas a la vez; por defecto 3, 1 = en serie).
# v7.03.2: la web se sirve una sola vez y las pruebas corren en paralelo (cada una con su navegador); los resultados salen en orden.
set -u
AQUI="$(cd "$(dirname "$0")" && pwd)";RAIZ="$(dirname "$AQUI")";PUERTO="${PUERTO:-8765}";PARALELO="${PARALELO:-3}"
SITIO="$(mktemp -d)";trap 'kill $SRV 2>/dev/null;rm -rf "$SITIO"' EXIT
# copia de la web sin las pruebas; el Supabase real se sustituye por mock.js, así que se quitan las comprobaciones de integridad
(cd "$RAIZ" && tar --exclude=./pruebas --exclude=./.git -cf - .) | (cd "$SITIO" && tar -xf -)
sed -i 's/ integrity="[^"]*"//; s/ crossorigin="anonymous"//' "$SITIO/index.html"
python3 -m http.server "$PUERTO" --bind 127.0.0.1 --directory "$SITIO" >/dev/null 2>&1 & SRV=$!
sleep 1
kill -0 $SRV 2>/dev/null || { echo "No se pudo servir la web en el puerto $PUERTO (¿hay otro ejecutar.sh en marcha?)";exit 2; }
export ASCENDR_URL="http://localhost:$PUERTO/index.html"
cd "$AQUI";ls datos/*Countermovement_Jump*.csv >/dev/null 2>&1 || python3 datos/generar_vald.py >/dev/null   # curvas de VALD inventadas (no se suben)
LISTA=("$@");[ ${#LISTA[@]} -eq 0 ] && LISTA=($(ls t[0-9]*.py | sed 's/\.py$//' | sort -V))
export DIRSAL="${SALIDA:-$AQUI/salida}";mkdir -p "$DIRSAL"
una(){ timeout 600 python3 "$1.py" >"$DIRSAL/$1.log" 2>&1; }
export -f una
printf '%s\n' "${LISTA[@]}" | xargs -P "$PARALELO" -I{} bash -c 'una {}'
TOT=0;MAL=0
for t in "${LISTA[@]}";do
  LOG="$DIRSAL/$t.log";ok=$(grep -c '^OK' "$LOG");fa=$(grep -c '^FALLA' "$LOG");ex=$(grep -c 'Traceback' "$LOG")
  TOT=$((TOT+1));[ "$fa" -gt 0 ] || [ "$ex" -gt 0 ] && MAL=$((MAL+1))
  printf '%-5s %3d bien  %2d fallos%s\n' "$t" "$ok" "$fa" "$([ "$ex" -gt 0 ] && echo '  (se interrumpió: ver el registro)')"
done
echo "== $((TOT-MAL)) de $TOT pruebas sin fallos (registros en $DIRSAL)"
[ "$MAL" -eq 0 ]
