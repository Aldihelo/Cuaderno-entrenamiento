"""Rutas comunes de las pruebas. SALIDA: carpeta para capturas (por defecto pruebas/salida, no se sube al repositorio).
CHROME: si se indica la variable CHROME (ruta del ejecutable), se usa ese navegador; si no, el Chromium de Playwright."""
import os
BASE=os.path.dirname(os.path.abspath(__file__))
DATOS=os.path.join(BASE,'datos')
MOCK=os.path.join(BASE,'mock.js')
SALIDA=os.environ.get('SALIDA') or os.path.join(BASE,'salida')
os.makedirs(SALIDA,exist_ok=True)
CHROME={'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {}
CHROME['args']=['--no-sandbox']
URL=os.environ.get('ASCENDR_URL','http://localhost:8765/index.html')   # la pone ejecutar.sh según PUERTO
