#!/bin/sh
# Comprueba tools/preflight.mjs con un árbol falso: debe detectar claves y descargas y aceptar un árbol limpio.
set -e
here=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R "$here/." "$work/repo"
cd "$work/repo"
node tools/preflight.mjs > /dev/null || { echo "FALLO: el repositorio limpio no debería dar problemas"; exit 1; }
mkdir -p frontend/src/environments backend/Api frontend/node_modules/x
echo "export const environment={apiKey:'AIzaSyA1234567890abcdefghijklmnopqrstuv'}" > frontend/src/environments/environment.ts
echo '{"ConnectionStrings":{"Default":"Server=.;Password=hunter2secret"}}' > backend/Api/appsettings.json
head -c 2000 /dev/urandom > cancion.mp3
echo x > frontend/node_modules/x/index.js
out=$(node tools/preflight.mjs) && { echo "FALLO: debería bloquear la subida"; exit 1; }
for want in "clave de API de Google" "cadena de conexión" "cancion.mp3"; do
  echo "$out" | grep -q "$want" || { echo "FALLO: no detectó $want"; exit 1; }
done
echo "$out" | grep -q node_modules && { echo "FALLO: node_modules debería estar ignorado"; exit 1; }
echo "preflight OK (árbol limpio aceptado; clave, contraseña y descarga detectadas)"
