# PericoAnalytics

Estadísticas de temporada regular NBA en tres plataformas. React y TypeScript comparten las pantallas de exploración, tendencias y comparación. Electron empaqueta la versión de Windows y Android WebView integra la navegación nativa. Todas las versiones consultan la misma API HTTPS.

## Desarrollo local

Requiere Node.js 24 y npm. Desde la carpeta que contiene package.json:

```sh
npm ci
npm test
npm run dev
```

Abrir http://localhost:5173. El servidor local usa SQLite en .cache/perico.sqlite.

## Vercel

Importar el repositorio a Vercel. Elegir el preset Other y Node.js 24. La carpeta raíz debe contener vercel.json y package.json. Crear una base de datos libSQL en Turso y configurar TURSO_DATABASE_URL y TURSO_AUTH_TOKEN en las variables del servidor de Vercel. El token necesita permisos de escritura. El primer acceso inicializa el esquema. vercel.json define la salida bundle/client y la función Node.js que sirve /api/.

## Datos

La base inicial proviene de los partidos finalizados de la temporada regular 2026–27 hasta el 7 de diciembre de 2026. Fuentes: https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard y https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary . El servidor recupera jornadas posteriores al recibir peticiones y reutiliza resultados recientes durante 15 minutos. Tras una pausa prolongada, varias peticiones pueden ser necesarias para completar las jornadas pendientes. El cliente muestra la fecha de corte. Para reconstruir la base inicial con una jornada cerrada: python3 scripts/import_season.py AAAA-MM-DD.

Los promedios usan las apariciones efectivas. Cada nueva comparación guarda una copia de las estadísticas de los dos jugadores al corte elegido. El código GUSWG7WH conserva el ejemplo de los playoffs de 2024. Para trasladar otros códigos antiguos, importa las filas de la tabla comparisons de la instalación anterior a Turso. Fotos de jugadores de ESPN; licencias tipográficas incluidas en web/media.

## Entregas nativas

Después de publicar en Vercel, definir API_ORIGIN como el dominio HTTPS de producción sin barra final y ejecutar npm run build.

- Windows x64: requiere Bash, NSIS y Electron 45.6.1 win32-x64 descomprimido. Definir ELECTRON_RUNTIME apuntando al directorio del runtime y ejecutar bash scripts/build-windows.sh.
- Android 9+: requiere Linux, JDK 21, zip, Android Platform 35 y Build Tools 35. Definir ANDROID_JAR, BUILD_TOOLS, KEYSTORE y SIGN_PASS_FILE. Usar la clave original con alias perico para actualizar la app existente. Ejecutar bash scripts/build-android.sh.

Las compilaciones de producción se escriben en release/. Mantener el respaldo de firma privado.
