// Revisión de seguridad antes de cada commit.
// 1) Bloquea archivos que no deben subirse (claves, copias de datos, exportaciones).
// 2) Busca claves y contraseñas dentro de los cambios con gitleaks.
import { spawnSync } from "node:child_process";

const patronesProhibidos = [
  /(^|\/)\.env(\.|$)/, // .env, .env.local, .env.production
  /\.(pem|key|p12|pfx)$/i, // llaves privadas y certificados
  /\.(dump|backup)$/i, // copias de la base de datos
  /(^|\/)exportaciones\//i, // exportaciones de datos reales
];
const patronesPermitidos = [/(^|\/)\.env\.example$/];

function ejecutar(comando, argumentos) {
  return spawnSync(comando, argumentos, { encoding: "utf8" });
}

function bloquear(lineas) {
  console.error("\nCOMMIT BLOQUEADO");
  for (const linea of lineas) console.error(linea);
  process.exit(1);
}

// 1. Archivos prohibidos por su nombre
const cambios = ejecutar("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"]);
if (cambios.status !== 0) {
  bloquear(["No se pudo leer la lista de archivos del commit.", cambios.stderr]);
}

const archivos = cambios.stdout
  .split("\n")
  .map((nombre) => nombre.trim())
  .filter(Boolean);

const prohibidos = archivos.filter(
  (nombre) =>
    patronesProhibidos.some((patron) => patron.test(nombre)) &&
    !patronesPermitidos.some((patron) => patron.test(nombre))
);

if (prohibidos.length > 0) {
  bloquear([
    "Estos archivos no deben subirse a GitHub:",
    ...prohibidos.map((nombre) => `  - ${nombre}`),
    "Quítalos del commit con: git restore --staged <archivo>",
  ]);
}

// 2. Claves y contraseñas dentro del contenido
if (archivos.length === 0) process.exit(0);

const opcionesComunes = ["--staged", "--redact", "--no-banner"];
let resultado = ejecutar("gitleaks", ["git", "--pre-commit", ...opcionesComunes]);

if (resultado.error && resultado.error.code === "ENOENT") {
  bloquear([
    "Falta instalar gitleaks.",
    "Instálalo con: winget install Gitleaks.Gitleaks",
    "Después cierra y abre la terminal de nuevo.",
  ]);
}

const textoDeSalida = `${resultado.stdout ?? ""}${resultado.stderr ?? ""}`;
if (resultado.status === 126 || /unknown (command|flag)/i.test(textoDeSalida)) {
  // Versión antigua de gitleaks: usa el comando anterior.
  resultado = ejecutar("gitleaks", ["protect", ...opcionesComunes]);
}

process.stdout.write(resultado.stdout ?? "");
process.stderr.write(resultado.stderr ?? "");

if (resultado.status !== 0) {
  bloquear([
    "gitleaks encontró una posible clave o contraseña (o no pudo revisar).",
    "Quita ese dato del archivo, usa .env.local y vuelve a intentar.",
    "Si la clave ya se subió a GitHub alguna vez, regenérala en su proveedor.",
  ]);
}

console.log("Revisión de seguridad correcta.");