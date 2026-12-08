# PericoAnalytics

Estadísticas de la temporada regular de la NBA 2026–27 en tres plataformas: web, Windows y Android. Una sola interfaz en React y TypeScript, una API común y una base de datos compartida.

**Descargas (builds de release):** https://github.com/Yoloddh/PericoAnalytics/releases/latest
**Web:** https://pericoanalytics.vercel.app

---

## 1. Objetivo de la app

Permitir que cualquier aficionado explore las estadísticas de los jugadores de la temporada regular de la NBA, vea cómo evoluciona su rendimiento y compare a dos jugadores. Cada comparación genera un código que se puede compartir y abrir desde cualquier plataforma.

## 2. Plataformas y stack

| Plataforma | Stack | Por qué |
|---|---|---|
| Web | React 18 + TypeScript, empaquetado con esbuild, alojado en Vercel | Es la base del producto: la interfaz se escribe una sola vez y se publica con una URL HTTPS pública. |
| Windows | Electron (x64) con instalador NSIS | Reutiliza la interfaz web sin reescribirla. El instalador es por usuario y no necesita permisos de administrador. |
| Android | Aplicación nativa en Java con WebView (minSdk 28, targetSdk 35) | Permite entregar un APK instalable con el mismo código de interfaz y con convenciones de Android: botón atrás, márgenes del sistema y bloqueo de enlaces externos. |
| API | Función Node.js en Vercel (`/api`) | Un único backend para las tres plataformas, así los datos y los códigos son los mismos en todas. |

**Decisión de arquitectura:** las tres plataformas comparten una sola base de código para la interfaz y una sola API. Se eligió así para mantener un producto coherente con un equipo pequeño: cualquier cambio se escribe una vez y llega a las tres. Cada plataforma solo aporta su envoltura nativa: WebView en Android y Electron en Windows.

## 3. Funciones principales

- **Explorar:** lista de jugadores con búsqueda, filtro por equipo, orden por puntos, rebotes o asistencias, y perfil de cada jugador.
- **Tendencias:** vista de la evolución del rendimiento durante la temporada.
- **Comparar:** compara a dos jugadores en todos los partidos o en los últimos 5, 10 o 20. Cada comparación guarda una copia de las estadísticas y devuelve un código de 8 caracteres.
- **Códigos compartidos:** un código creado en una plataforma se abre en las demás, porque se guarda en la base de datos común.
- **Datos al día:** el servidor recupera las jornadas nuevas, reutiliza los resultados recientes durante 15 minutos y muestra la fecha de corte en la interfaz.

## 4. Cómo instalar o abrir cada build

| Plataforma | Archivo | Cómo abrirlo |
|---|---|---|
| Web | https://pericoanalytics.vercel.app | Abrir el enlace en un navegador moderno. |
| Windows | `PericoAnalytics-Windows-x64.exe` | Descargarlo desde la página de Releases y ejecutarlo. Si SmartScreen avisa porque el instalador no está firmado, pulsar **Más información → Ejecutar de todas formas**. Crea accesos directos en el escritorio y en el menú Inicio. |
| Android | `PericoAnalytics-Android.apk` | Copiarlo al teléfono y abrirlo. Hay que permitir la instalación de apps de origen desconocido para el navegador o el gestor de archivos que se use. |

## 5. Restricciones

- **Windows:** 10 u 11, arquitectura x64. El instalador no está firmado con certificado.
- **Android:** 9 o superior (API 28). APK firmado con una clave propia, no publicado en Google Play.
- **Todas las plataformas:** requieren conexión a internet, porque la interfaz y los datos se consultan al servidor.
- **Datos:** la base inicial llega hasta el 7 de diciembre de 2026. Las jornadas posteriores se cargan al recibir peticiones; tras una pausa larga pueden hacer falta varias para completarlas.
- **Cuentas:** no hay inicio de sesión. Lo que se comparte entre plataformas son los códigos de comparación.

## 6. Servicios externos

| Servicio | Uso |
|---|---|
| Vercel | Aloja la interfaz web y la función de la API. |
| Turso (libSQL) | Guarda las comparaciones compartidas y la caché de partidos por día. |
| API pública de ESPN | Fuente de resultados y estadísticas de partidos (`scoreboard` y `summary`). No es una API oficial documentada. |

Las fotos de los jugadores provienen de ESPN. Las licencias de las tipografías están en `web/media`.

---

## Compilar las versiones nativas

Después de desplegar, definir `API_ORIGIN` con el dominio HTTPS de producción, sin barra final, y ejecutar `npm run build`.

- **Windows:** requiere Bash, NSIS y el runtime de Electron `win32-x64` descomprimido. Definir `ELECTRON_RUNTIME` y `MAKENSIS`, y ejecutar `bash scripts/build-windows.sh`. El resultado queda en `release/`.
- **Android:** el APK de release se genera desde Android Studio con **Build → Generate Signed App Bundle or APK**. La carpeta `android/` contiene el código de la actividad, que también se puede compilar con `scripts/build-android.sh`.
