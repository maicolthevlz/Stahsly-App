#!/bin/sh
# Comprueba que .gitignore excluye dependencias, compilados, secretos y descargas,
# y que NO excluye código fuente con nombres parecidos (p. ej. la funcionalidad "downloads").
# Uso: sh tools/check-gitignore.sh   (desde la raíz del repositorio)
cd "$(dirname "$0")/.." || exit 2
fails=$(mktemp)
while read -r f; do
  [ -z "$f" ] && continue
  git check-ignore -q --no-index "$f" || echo "NO IGNORADO: $f" >> "$fails"
done <<'LIST'
frontend/node_modules/x/index.js
frontend/.angular/cache/a
frontend/dist/stashly/index.html
backend/Stashly.Api/bin/Debug/net8.0/Stashly.Api.dll
backend/Stashly.Api/obj/project.assets.json
backend/Stashly.Api/appsettings.Development.local.json
.env
.env.production
backend/Stashly.Api/wwwroot/downloads/song.mp3
downloads/video.mp4
backend/Stashly.Api/stashly.db
backend/tools/yt-dlp.exe
backend/tools/ffmpeg.exe
video.mp4.part
backend/Stashly.Api/api.log
.vs/config/applicationhost.config
backend/Stashly.Api.Tests/TestResults/x.trx
android/app/build/outputs/apk/debug/app-debug.apk
release.keystore
LIST
while read -r f; do
  [ -z "$f" ] && continue
  git check-ignore -q --no-index "$f" && echo "IGNORADO POR ERROR: $f" >> "$fails"
done <<'LIST'
README.md
.env.example
frontend/src/app/features/downloads/downloads.component.ts
frontend/src/app/features/downloads/download-queue.service.ts
frontend/src/app/core/logs/log.service.ts
frontend/src/app/features/player/player.component.ts
frontend/src/assets/sounds/click.mp3
frontend/angular.json
frontend/package-lock.json
backend/Stashly.Api/appsettings.json
backend/Stashly.Api/appsettings.Development.json
backend/Stashly.Api/Services/Downloads/DownloadQueue.cs
backend/Stashly.Api/Services/Ffmpeg/FfmpegRunner.cs
backend/Stashly.Api/Stashly.Api.csproj
backend/Stashly.sln
.vscode/extensions.json
LIST
if [ -s "$fails" ]; then cat "$fails"; rm -f "$fails"; exit 1; fi
rm -f "$fails"; echo ".gitignore OK (35 rutas comprobadas)"
