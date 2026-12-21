#!/usr/bin/env node
// Revisión previa a subir el código local de Stashly. Ejecútalo DENTRO del clon, después de copiar
// frontend/ y backend/ y ANTES de "git add": node tools/preflight.mjs
// Lista lo que git subiría (respetando .gitignore) y detiene la subida si encuentra posibles secretos,
// contenido multimedia descargado, binarios de terceros o archivos muy grandes. No modifica nada.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const MAX_MB = 5;
const MEDIA = /\.(mp3|mp4|m4a|webm|mkv|flac|opus|ogg|wav|aac|mov|avi)$/i;
const BINARY = /\.(exe|dll|so|dylib|apk|aab|jks|keystore|pfx|p12|zip|7z|rar)$/i;
const TEXT = /\.(json|ts|js|mjs|cjs|cs|config|xml|yml|yaml|env|txt|md|html|properties|ini|toml)$/i;
// Patrones de claves habituales y asignaciones con valor en ficheros de configuración.
const SECRET_PATTERNS = [
  [/AIza[0-9A-Za-z_\-]{35}/, 'clave de API de Google'],
  [/sk-[A-Za-z0-9]{20,}/, 'clave secreta tipo sk-'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'clave privada'],
  [/(xox[abpr]-[0-9A-Za-z-]{10,})/, 'token de Slack'],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, 'token de GitHub'],
  [/(password|pwd)\s*=\s*[^;"'\s]{4,}/i, 'contraseña dentro de una cadena de conexión'],
  [/["']?(api[_-]?key|apikey|client[_-]?secret|secret|password|pwd|token|connectionstring)["']?\s*[:=]\s*["'][^"'\s]{6,}["']/i, 'valor de clave/contraseña escrito en el código'],
];

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
let files;
try {
  files = git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean);
} catch {
  console.error('Ejecuta este script dentro del clon de Stahsly-App.'); process.exit(2);
}

const problems = [], warnings = [], byTop = new Map();
for (const f of files) {
  let st; try { st = statSync(f); } catch { continue; }
  if (!st.isFile()) continue;
  const top = f.includes('/') ? f.split('/')[0] + '/' : '(raíz)';
  const t = byTop.get(top) || { n: 0, bytes: 0 }; t.n++; t.bytes += st.size; byTop.set(top, t);
  const mb = st.size / 1048576;
  if (mb > MAX_MB) problems.push(`${f}: ${mb.toFixed(1)} MB (más de ${MAX_MB} MB)`);
  if (BINARY.test(f)) problems.push(`${f}: binario o paquete; no debería versionarse`);
  if (MEDIA.test(f)) {
    if (/(^|\/)assets\//.test(f) && mb < 1) warnings.push(`${f}: audio/vídeo en assets; súbelo solo si es un recurso propio de la interfaz`);
    else problems.push(`${f}: archivo multimedia; las descargas de usuarios o proveedores no se suben`);
  }
  if (TEXT.test(f) && st.size < 2 * 1048576) {
    const text = readFileSync(f, 'utf8');
    for (const [re, what] of SECRET_PATTERNS) {
      const m = text.match(re); if (!m) continue;
      const line = text.slice(0, m.index).split('\n').length;
      if (/\.example$|example|placeholder|changeme|<[^>]+>|\$\{|\{\{/i.test(m[0]) || /\.env\.example$/.test(f)) continue;
      problems.push(`${f}:${line}: posible ${what}`);
    }
  }
}

console.log('Inventario de lo que se subiría (respetando .gitignore):');
for (const [top, t] of [...byTop].sort()) console.log(`  ${top.padEnd(24)} ${String(t.n).padStart(6)} archivos  ${(t.bytes / 1048576).toFixed(2).padStart(8)} MB`);
console.log(`  Total: ${files.length} rutas`);
if (warnings.length) { console.log('\nRevisar:'); for (const w of warnings) console.log('  - ' + w); }
if (problems.length) {
  console.log('\nNO SUBIR TODAVÍA. Corrige o excluye esto primero:'); for (const p of problems) console.log('  - ' + p);
  console.log('\nLas claves van a user-secrets de .NET o a variables de entorno; sube solo un .env.example sin valores.');
  process.exit(1);
}
console.log('\nSin problemas detectados. Revisa igualmente "git status" antes del commit.');
