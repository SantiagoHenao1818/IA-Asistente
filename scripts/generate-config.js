#!/usr/bin/env node
/* Genera js/config.js a partir de .env.
 *
 * ADVERTENCIA: el archivo generado expone las claves al navegador. Es una
 * solución solo para entornos locales/de prueba. js/config.js está ignorado
 * por git y debe regenerarse con `npm run config` después de editar .env.
 */

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const envPath = path.join(root, ".env");
const outPath = path.join(root, "js", "config.js");

// Variables de entorno aceptadas. El primero en la lista gana si hay alias.
const KEY_VARS = {
  GEMINI_API_KEY: "gemini",
  GOOGLE_API_KEY: "gemini",
  GOOGLE_GEMINI_API_KEY: "gemini",
  OPENROUTER_API_KEY: "openrouter",
  DEEPSEEK_API_KEY: "deepseek",
  GROQ_API_KEY: "groq",
  MISTRAL_API_KEY: "mistral",
  OPENAI_API_KEY: "custom",
  CUSTOM_API_KEY: "custom",
};

const MODEL_VARS = {
  GEMINI_MODEL: "gemini",
  OPENROUTER_MODEL: "openrouter",
  DEEPSEEK_MODEL: "deepseek",
  GROQ_MODEL: "groq",
  MISTRAL_MODEL: "mistral",
  CUSTOM_MODEL: "custom",
};

function readEnv(file) {
  const result = {};
  if (!fs.existsSync(file)) return result;

  for (const rawLine of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const normalized = line.replace(/^export\s+/, "");
    const eq = normalized.indexOf("=");
    if (eq === -1) continue;

    const name = normalized.slice(0, eq).trim();
    let value = normalized.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[name] = value;
  }
  return result;
}

function collect(env, mapping) {
  const out = {};
  for (const [envName, providerId] of Object.entries(mapping)) {
    const value = env[envName];
    if (value && !out[providerId]) out[providerId] = value;
  }
  return out;
}

const env = readEnv(envPath);
const apiKeys = collect(env, KEY_VARS);
const models = collect(env, MODEL_VARS);

// NEXUS_MODEL se aplica al proveedor por defecto (Gemini) si no hay uno específico.
if (env.NEXUS_MODEL && !models.gemini) models.gemini = env.NEXUS_MODEL;

const config = {
  apiKeys,
  models,
  baseUrl: env.NEXUS_BASE_URL || env.OPENAI_BASE_URL || env.CUSTOM_BASE_URL || "",
  agent: env.NEXUS_AGENT || "",
  generatedAt: new Date().toISOString(),
};

const output = [
  "/* Archivo generado automáticamente desde .env por scripts/generate-config.js.",
  " * NO editar a mano. Las claves quedan visibles en el navegador: usar solo en local.",
  " */",
  `window.NEXUS_CONFIG = ${JSON.stringify(config, null, 2)};`,
  "",
].join("\n");

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output, "utf8");

const providers = Object.keys(apiKeys);
console.log(
  providers.length
    ? `js/config.js generado. Keys inyectadas para: ${providers.join(", ")}.`
    : "js/config.js generado, pero no se encontraron API keys en .env."
);
if (!fs.existsSync(envPath)) {
  console.warn("No se encontró .env en la raíz del proyecto.");
}
