# Integrar el código local de Stashly en GitHub

**Estado comprobado el 21 de diciembre de 2026 (02:10 y 23:50 UTC):** este repositorio (`maicolthevlz/Stahsly-App`, con la ortografía "Stahsly") solo contiene documentación. Tiene un README, el Sprint 1 y la rama `chore/sync-stashly-status-2026-11-07` (PR #1), que añade el Sprint 2. No hay código Angular ni ASP.NET Core, ni `package.json`, ni `.sln`. Según el PR #1, la implementación vive fuera de este repositorio.

Por eso **no se pudo compilar, probar ni mejorar el código de Stashly**. Esta rama prepara el repositorio para recibirlo sin subir secretos, dependencias ni contenido descargado. Cuando el código esté en GitHub, la siguiente revisión puede trabajar sobre él.

## Qué añade esta rama

| Archivo | Para qué |
|---|---|
| `.gitignore` | Antes estaba vacío. Ahora excluye `node_modules`, `.angular`, `dist`, `bin`, `obj`, `.env`, claves, bases de datos locales, carpetas de descargas en tiempo de ejecución, `yt-dlp.exe` y `ffmpeg.exe`, y APK y keystores. **No** excluye carpetas de código con nombres parecidos, como `src/app/features/downloads/`. |
| `tools/preflight.mjs` | Inventario de lo que se subiría y bloqueo si hay claves, descargas, binarios o archivos grandes. `tools/preflight-selftest.sh` lo prueba con un árbol falso. |
| `tools/check-gitignore.sh` | Comprueba 35 rutas típicas: 19 que deben ignorarse y 16 que deben quedarse. Ejecútalo con `sh tools/check-gitignore.sh` desde Git Bash. |
| `.github/workflows/ci.yml` | Siempre revisa `.gitignore` y que no haya secretos ni descargas versionados. Si encuentra `angular.json`, ejecuta `npm ci` y `npm run build`. Si encuentra un `.sln`, ejecuta `dotnet build` y `dotnet test`. Hoy GitHub Actions no arranca en la cuenta por un problema de facturación, así que el flujo quedará listo hasta que se resuelva. |

## Pasos en tu PC (Windows)

Supuesto: tu proyecto local tiene una carpeta del frontend Angular y otra del backend ASP.NET Core. Cambia las rutas `C:\ruta\...` por las tuyas.

```powershell
git clone https://github.com/maicolthevlz/Stahsly-App.git
cd Stahsly-App
git fetch origin claude/stashly-base-integracion
git switch -c sync/codigo-local origin/claude/stashly-base-integracion

robocopy "C:\ruta\stashly\frontend" frontend /E /XD node_modules .angular dist
robocopy "C:\ruta\stashly\backend"  backend  /E /XD bin obj .vs TestResults

sh tools/check-gitignore.sh
node tools/preflight.mjs
git add -A
git status
```

`node tools/preflight.mjs` muestra el inventario de lo que se subiría por carpeta y **se detiene** si encuentra posibles claves (Google, GitHub, Slack, `sk-`, claves privadas, contraseñas en cadenas de conexión, `apiKey: "..."`), archivos multimedia fuera de `assets/`, binarios o archivos de más de 5 MB. No cambia nada. Antes de confirmar el commit, revisa también la lista de `git status` con la sección siguiente. Después:

```powershell
git commit -m "feat: importar código Angular + ASP.NET Core de Stashly"
git push -u origin sync/codigo-local
```

Abre el PR contra `main` sin unirlo. Así se puede revisar con calma.

Si tu carpeta local ya es un repositorio git con historial propio, conserva ese historial. Añade este remoto (`git remote add github https://github.com/maicolthevlz/Stahsly-App.git`) y sube una rama nueva. Con robocopy el historial se pierde.

## Revisión antes del push

1. **Claves de proveedores:** busca claves de API en `appsettings*.json`, `environment*.ts` y `.env`. Pásalas a *user-secrets* de .NET (`dotnet user-secrets set ...`) o a variables de entorno. Sube solo un `.env.example` sin valores.
2. **Contenido descargado:** ningún `.mp3`, `.mp4`, `.webm`, `.m4a` ni miniatura descargada de un proveedor debe aparecer en `git status`. Los sonidos propios de la interfaz en `assets/` sí se pueden subir.
3. **Binarios de terceros:** no subas `yt-dlp.exe`, `ffmpeg.exe` ni `ffprobe.exe`. Documenta cómo instalarlos (`winget install yt-dlp.yt-dlp` y `winget install Gyan.FFmpeg`).
4. **Licencias:** si el backend redistribuye ffmpeg, aplica su licencia LGPL o GPL según la compilación. Si usas una librería GPL, como NewPipeExtractor, esa licencia se extiende a la app. Anota en el README qué librerías usa Stashly y su licencia.
5. **Condiciones de cada proveedor:** el README dice que se descarga "cuando la fuente utilizada y sus condiciones lo permitan". El código debería tener esa regla por proveedor, por ejemplo una lista explícita de fuentes que permiten descarga. No debería depender solo de que la descarga técnica funcione. Algunas plataformas prohíben descargar fuera de sus propias apps.

## Qué revisar cuando el código esté en GitHub

Estos son los puntos del encargo de Voran para Stashly. No se pudieron comprobar porque no hay código.

- **Cola de descargas:** al cerrar la app o reiniciar el backend a mitad de una descarga, el trabajo debe retomarse o marcarse como fallido, sin quedar "en curso" para siempre. También hay que borrar los archivos `.part`.
- **Reproducción:** "Continuar" debe guardar la posición y retirar lo terminado (HU15). El cambio de fuente o *fallback* no debe mostrar errores técnicos crudos (HU05).
- **Metadatos:** si falta la duración, la miniatura o el formato, la vista no debe romperse (US-07).
- **Frontend y backend:** los estados de carga, error y vacío deben funcionar en móvil (HU18). Revisar también los tiempos de espera de las llamadas a proveedores y que un proveedor caído no bloquee a los demás (HU13).
- **Mi Stash:** los filtros y el orden deben funcionar con muchos elementos (HU10).
- **Android:** no hay empaquetado. Si se quiere un APK, la opción natural para Angular es Capacitor. El backend ASP.NET Core tendría que estar en un servidor alcanzable desde el teléfono.
