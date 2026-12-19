/* NEXUS AI - app.js
 * Chat puro con respuestas en streaming (SSE), documentación verificada,
 * configuración multi-proveedor y clave inyectada desde .env.
 */

const STORAGE_KEYS = {
  provider: "nexus_provider",
  apiKeys: "nexus_api_keys",
  apiKey: "nexus_api_key", // compatibilidad con versiones anteriores
  model: "nexus_model",
  agent: "nexus_agent",
  baseUrl: "nexus_base_url",
  disabledInjected: "nexus_injected_disabled",
  learnedAnswers: "nexus_learned_answers",
  pendingQuestions: "nexus_pending_questions",
};

// Configuración inyectada desde .env por scripts/generate-config.js (js/config.js).
// ADVERTENCIA: al estar en el navegador, estas claves son visibles para el usuario.
function getInjectedConfig() {
  const cfg = window.NEXUS_CONFIG;
  return cfg && typeof cfg === "object" ? cfg : {};
}

function getInjectedKey(providerId) {
  const keys = getInjectedConfig().apiKeys;
  return keys && typeof keys === "object"
    ? String(keys[providerId] || "").trim()
    : "";
}

function getDisabledInjected() {
  const value = loadJSON(STORAGE_KEYS.disabledInjected, {});
  return value && typeof value === "object" ? value : {};
}

function setInjectedDisabled(providerId, disabled) {
  const value = getDisabledInjected();
  if (disabled) value[providerId] = true;
  else delete value[providerId];
  saveJSON(STORAGE_KEYS.disabledInjected, value);
}

// Origen de la clave activa: "user" (localStorage), "env" (.env) o "none".
function getActiveKeySource(providerId = getProvider().id) {
  const keys = getApiKeys();
  if (keys[providerId]) return "user";
  if (providerId === DEFAULT_PROVIDER && localStorage.getItem(STORAGE_KEYS.apiKey)) return "user";
  if (!getDisabledInjected()[providerId] && getInjectedKey(providerId)) return "env";
  return "none";
}

// Proveedores soportados. Solo modelos disponibles en dic 2026.
const PROVIDERS = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    type: "gemini",
    keyLabel: "API Key de Google AI Studio",
    placeholder: "AIza...",
    docs: "https://aistudio.google.com/app/apikey",
    defaultModel: "gemini-3.1-flash-lite",
    models: [
      { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite", note: "Estable · recomendado" },
      { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", note: "Alternativa · puede estar saturado" },
      { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "Nuevo · equilibrado" },
      { id: "gemini-4-argon", label: "Gemini 4 Argon", note: "Rápido y eficiente" },
      { id: "gemini-4-carbon", label: "Gemini 4 Carbon", note: "Razonamiento avanzado" },
      { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash", note: "Estable anterior" },
      { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", note: "Económico" },
    ],
  },
  openrouter: {
    id: "openrouter",
    name: "OpenRouter",
    type: "openai",
    keyLabel: "API Key de OpenRouter",
    placeholder: "sk-or-v1-...",
    docs: "https://openrouter.ai/keys",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    defaultModel: "openai/gpt-5.4-mini",
    models: [
      { id: "openai/gpt-5.4-mini", label: "GPT-5.4 mini", note: "Recomendado · equilibrado" },
      { id: "openai/gpt-5.4-nano", label: "GPT-5.4 nano", note: "Económico" },
      { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", note: "Vía OpenRouter" },
      { id: "google/gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "Vía OpenRouter" },
      { id: "anthropic/claude-haiku-5-5", label: "Claude Haiku 5.5", note: "Rápido y barato" },
      { id: "deepseek/deepseek-v4.1-flash-1017", label: "DeepSeek V4.1 Flash", note: "Muy económico" },
      { id: "qwen/qwen3.8-flash", label: "Qwen 3.8 Flash", note: "Alternativa abierta" },
      { id: "openai/gpt-4o-mini", label: "GPT-4o mini", note: "Clásico · estable" },
    ],
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    type: "openai",
    keyLabel: "API Key de DeepSeek",
    placeholder: "sk-...",
    docs: "https://platform.deepseek.com/api-keys",
    endpoint: "https://api.deepseek.com/v1/chat/completions",
    defaultModel: "deepseek-v4-flash",
    models: [
      { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash", note: "Rápido · recomendado" },
      { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", note: "Razonamiento avanzado" },
      { id: "deepseek-chat", label: "DeepSeek Chat (alias)", note: "Compatibilidad · modo estándar" },
      { id: "deepseek-reasoner", label: "DeepSeek Reasoner (alias)", note: "Compatibilidad · pensamiento" },
    ],
  },
  groq: {
    id: "groq",
    name: "Groq",
    type: "openai",
    keyLabel: "API Key de Groq",
    placeholder: "gsk_...",
    docs: "https://console.groq.com/keys",
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    defaultModel: "openai/gpt-oss-120b",
    models: [
      { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", note: "Producción · recomendado" },
      { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B", note: "Muy rápido" },
      { id: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B", note: "Preview · rápido" },
    ],
  },
  mistral: {
    id: "mistral",
    name: "Mistral AI",
    type: "openai",
    keyLabel: "API Key de Mistral",
    placeholder: "...",
    docs: "https://console.mistral.ai/api-keys/",
    endpoint: "https://api.mistral.ai/v1/chat/completions",
    defaultModel: "mistral-small-2603",
    models: [
      { id: "mistral-small-2603", label: "Mistral Small 4", note: "Recomendado · económico" },
      { id: "mistral-large-4", label: "Mistral Large 4", note: "Alta calidad · 1M contexto" },
      { id: "mistral-medium-2604", label: "Mistral Medium 3.5", note: "Equilibrado" },
      { id: "ministral-8b-2512", label: "Ministral 3 8B", note: "Ligero" },
    ],
  },
  custom: {
    id: "custom",
    name: "OpenAI compatible (personalizado)",
    type: "openai",
    keyLabel: "API Key del proveedor",
    placeholder: "sk-...",
    docs: "https://platform.openai.com/api-keys",
    endpoint: null, // se toma de base-url-input
    defaultModel: "gpt-4o-mini",
    models: [
      { id: "gpt-4o-mini", label: "gpt-4o-mini", note: "Modelo genérico" },
      { id: "gpt-5-mini", label: "gpt-5-mini", note: "Modelo genérico" },
    ],
  },
};

// Catálogo compartido con la calculadora (data/models.js): si existe, es la
// fuente única de modelos; si no, se conservan las listas de arriba como respaldo.
function applyModelCatalog() {
  const catalog = window.NEXUS_CATALOG;
  const providers = catalog && typeof catalog === "object" ? catalog.providers : null;
  if (!providers) return;
  for (const provider of Object.values(PROVIDERS)) {
    const entry = providers[provider.id];
    if (!entry) continue;
    if (Array.isArray(entry.models) && entry.models.length > 0) {
      provider.models = entry.models.map((m) => ({ id: m.id, label: m.label, note: m.note }));
    }
    if (typeof entry.defaultModel === "string" && entry.defaultModel) {
      provider.defaultModel = entry.defaultModel;
    }
  }
}
applyModelCatalog();

const DEFAULT_PROVIDER = "gemini";

// IDs retirados por sus proveedores: nunca se usan, ni guardados ni inyectados.
const DEPRECATED_MODELS = new Set([
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.5-flash-preview-05-20",
  "gemini-2.5-pro-preview-05-06",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "gemma2-9b-it",
]);

const AGENTS = [
  {
    id: "nexus",
    name: "NEXUS General",
    icon: "✳",
    role: "Asistente general",
    prompt: "Eres NEXUS AI, un asistente educativo general. Responde de forma clara, útil y concisa.",
  },
  {
    id: "research",
    name: "Investigador",
    icon: "⌕",
    role: "Análisis documental",
    description: "Compara documentos y explica con más detalle la evidencia encontrada.",
    prompt: "Eres NEXUS Investigador, un agente especializado en análisis documental. Explica la evidencia encontrada, cita el documento relevante y señala límites si la información es parcial.",
  },
  {
    id: "support",
    name: "Soporte Técnico",
    icon: "🛠",
    role: "Guía paso a paso",
    description: "Da instrucciones prácticas y pasos claros para resolver dudas.",
    prompt: "Eres NEXUS Soporte, un agente de apoyo técnico y operativo. Responde con pasos claros, checks prácticos y recomendaciones accionables basadas solo en los documentos.",
  },
  {
    id: "summary",
    name: "Resumen Ejecutivo",
    icon: "▤",
    role: "Síntesis",
    description: "Entrega respuestas breves, estructuradas y fáciles de escanear.",
    prompt: "Eres NEXUS Resumen, un agente de síntesis ejecutiva. Responde en forma breve, con puntos clave y conclusión, basándote únicamente en los documentos.",
  },
];

// ---------- Estado ----------
let docsCatalog = [];
let openRouterModels = [];
let lastQuestion = "¿Cuándo es la sesión de IA?";
let busy = false;

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const conversation = $("conversation");
const questionInput = $("question");
const sendBtn = $("send-btn");
const form = $("question-form");

// ---------- Utilidades ----------
function escapeHTML(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeQuestion(question) {
  return String(question)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getLearnedAnswers() {
  const entries = loadJSON(STORAGE_KEYS.learnedAnswers, []);
  return Array.isArray(entries)
    ? entries.filter((entry) => entry && typeof entry.question === "string" && typeof entry.answer === "string" && Array.isArray(entry.sources))
    : [];
}

function getLearnedAnswer(question) {
  const normalized = normalizeQuestion(question);
  return getLearnedAnswers().find((entry) => normalizeQuestion(entry.question) === normalized);
}

function saveLearnedAnswer(entry) {
  const answers = getLearnedAnswers().filter((item) => normalizeQuestion(item.question) !== normalizeQuestion(entry.question));
  answers.unshift(entry);
  saveJSON(STORAGE_KEYS.learnedAnswers, answers.slice(0, 25));
  const pending = loadJSON(STORAGE_KEYS.pendingQuestions, []);
  if (Array.isArray(pending)) {
    saveJSON(STORAGE_KEYS.pendingQuestions, pending.filter((item) => normalizeQuestion(item.question) !== normalizeQuestion(entry.question)));
  }
}

function savePendingQuestion(question) {
  const pending = loadJSON(STORAGE_KEYS.pendingQuestions, []);
  const items = Array.isArray(pending) ? pending : [];
  if (items.some((item) => normalizeQuestion(item.question) === normalizeQuestion(question))) return;
  items.unshift({ question, createdAt: Date.now() });
  saveJSON(STORAGE_KEYS.pendingQuestions, items.slice(0, 25));
}

function learnedAnswerAsDoc(entry) {
  return {
    id: `learned-${entry.createdAt}`,
    categoria: entry.source === "manual" ? "Aporte verificado" : "Consulta web",
    titulo: entry.title || entry.question,
    url: entry.sources[0]?.url || "",
    contenido: entry.answer,
  };
}

function getRelatedLearnedAnswers(question) {
  const terms = new Set(normalizeQuestion(question).split(" ").filter((term) => term.length >= 4));
  if (!terms.size) return [];
  return getLearnedAnswers()
    .map((entry) => {
      const overlap = normalizeQuestion(`${entry.question} ${entry.answer}`)
        .split(" ")
        .filter((term) => terms.has(term)).length;
      return { entry, overlap };
    })
    .filter((item) => item.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 5)
    .map((item) => item.entry);
}

function getProvider() {
  const id = localStorage.getItem(STORAGE_KEYS.provider) || DEFAULT_PROVIDER;
  return PROVIDERS[id] || PROVIDERS[DEFAULT_PROVIDER];
}

function setProvider(id) {
  const provider = PROVIDERS[id] || PROVIDERS[DEFAULT_PROVIDER];
  localStorage.setItem(STORAGE_KEYS.provider, provider.id);
  return provider;
}

function getApiKeys() {
  const keys = loadJSON(STORAGE_KEYS.apiKeys, {});
  return keys && typeof keys === "object" ? keys : {};
}

function getApiKey(providerId = getProvider().id) {
  if (providerId === "openrouter") return "server-managed";
  const keys = getApiKeys();
  let key = keys[providerId] || "";
  // Migración desde la versión anterior (una sola clave Gemini)
  if (!key && providerId === DEFAULT_PROVIDER) key = localStorage.getItem(STORAGE_KEYS.apiKey) || "";
  // Fallback: clave inyectada desde .env, salvo que el usuario la haya borrado.
  if (!key && !getDisabledInjected()[providerId]) key = getInjectedKey(providerId);
  return String(key).replace(/\s+/g, "").trim();
}

function getModel(provider = getProvider()) {
  let saved = localStorage.getItem(`${STORAGE_KEYS.model}_${provider.id}`)
    || (provider.id === DEFAULT_PROVIDER ? localStorage.getItem(STORAGE_KEYS.model) : "")
    || "";
  if (!saved) saved = String(getInjectedConfig().models?.[provider.id] || "").trim();
  if (!saved && provider.id === DEFAULT_PROVIDER) saved = String(getInjectedConfig().model || "").trim();
  if (provider.id === "gemini" && (!saved || saved === "gemini-3.8-flash")) saved = "gemini-3.1-flash-lite";
  if (DEPRECATED_MODELS.has(saved.trim())) saved = "";
  return saved.trim() || provider.defaultModel;
}

function setModel(providerId, model) {
  localStorage.setItem(`${STORAGE_KEYS.model}_${providerId}`, model);
}

function getBaseUrl() {
  const saved = (localStorage.getItem(STORAGE_KEYS.baseUrl) || "").trim();
  return saved || String(getInjectedConfig().baseUrl || "").trim();
}

function getAgent() {
  const id = localStorage.getItem(STORAGE_KEYS.agent)
    || String(getInjectedConfig().agent || "").trim()
    || AGENTS[0].id;
  return AGENTS.find((a) => a.id === id) || AGENTS[0];
}

function setAgent(id) {
  const agent = AGENTS.find((a) => a.id === id) || AGENTS[0];
  localStorage.setItem(STORAGE_KEYS.agent, agent.id);
  return agent;
}

// ---------- Docs ----------
async function loadDocs() {
  const candidates = ["./data/docs.json", "data/docs.json"];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        docsCatalog = data;
        return;
      }
    } catch (err) {
      console.warn(`No se pudo cargar ${url}:`, err);
    }
  }

  if (Array.isArray(window.NEXUS_DOCS) && window.NEXUS_DOCS.length > 0) {
    docsCatalog = window.NEXUS_DOCS;
    console.info("Usando catálogo local de respaldo (NEXUS_DOCS).");
  } else {
    console.error("No se pudo cargar el catálogo de documentos.");
    docsCatalog = [];
  }
}

// ---------- API multi-proveedor con streaming ----------
function parseAIJSON(text) {
  if (!text) throw new Error("La API no devolvió contenido.");
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("La respuesta de la API no fue un JSON válido.");
  }
}

async function readApiError(response, model, provider) {
  const errorText = await response.text().catch(() => "");
  let apiMsg = "";
  try {
    const parsed = JSON.parse(errorText);
    apiMsg = parsed?.error?.message || parsed?.message || "";
  } catch {
    apiMsg = errorText.slice(0, 180);
  }
  const detail = `Error HTTP ${response.status} (${provider.name} / ${model})${apiMsg ? `: ${apiMsg}` : ""}`;
  return { detail, apiMsg, status: response.status };
}

// Consume un flujo SSE y entrega el texto acumulado en cada fragmento.
async function consumeSSE(response, extractText, onChunk) {
  const contentType = response.headers?.get?.("content-type") || "";
  // Algunos proveedores ignoran "stream" y devuelven un JSON normal.
  if (!response.body || /application\/json/i.test(contentType)) {
    const text = extractText(await response.json()) || "";
    if (text && onChunk) onChunk(text, text);
    return text;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const raw = trimmed.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      let text = "";
      try {
        text = extractText(JSON.parse(raw)) || "";
      } catch {
        continue;
      }
      if (!text) continue;
      full += text;
      if (onChunk) onChunk(full, text);
    }
  }
  return full;
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.map((p) => (typeof p.text === "string" ? p.text : "")).join("");
}

function extractOpenAIText(data) {
  const choice = data?.choices?.[0];
  return choice?.delta?.content || choice?.message?.content || "";
}

async function callGeminiStream(model, apiKey, prompt, onChunk) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
  const send = (generationConfig) => fetch(`${endpoint}&key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      generationConfig,
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  let response = await send({ responseMimeType: "application/json" });
  if (!response.ok) {
    const err = await readApiError(response, model, PROVIDERS.gemini);
    // Si el streaming está saturado, usar el endpoint estable no-streaming.
    if ([429, 503, 504].includes(response.status) || /demand|capacity|unavailable/i.test(err.apiMsg)) {
      const fallback = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generationConfig: { responseMimeType: "application/json" },
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });
      if (!fallback.ok) throw new Error((await readApiError(fallback, model, PROVIDERS.gemini)).detail);
      const data = await fallback.json();
      const text = extractGeminiText(data);
      if (text && onChunk) onChunk(text, text);
      return text;
    }
    // Algunos modelos no aceptan responseMimeType: reintentamos sin él.
    if (response.status === 400 && /mime|json|generationconfig/i.test(err.apiMsg)) {
      response = await send({});
      if (!response.ok) throw new Error((await readApiError(response, model, PROVIDERS.gemini)).detail);
    } else {
      throw new Error(err.detail);
    }
  }
  return consumeSSE(response, extractGeminiText, onChunk);
}

async function callOpenAIStream(provider, model, apiKey, systemPrompt, userContent, onChunk) {
  let endpoint = provider.endpoint;
  if (!endpoint) {
    const base = getBaseUrl().replace(/\/+$/, "");
    if (!base) throw new Error("Configura la URL base del proveedor personalizado (ej. https://api.ejemplo.com/v1).");
    endpoint = `${base}/chat/completions`;
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (provider.id === "openrouter") {
    headers["HTTP-Referer"] = location.origin || "https://localhost";
    headers["X-Title"] = "NEXUS AI";
  }

  const baseBody = {
    model,
    stream: true,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
  };
  const variants = [
    { ...baseBody, response_format: { type: "json_object" } },
    baseBody, // fallback si el proveedor no soporta response_format
  ];

  let lastErr = null;
  for (const body of variants) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    if (response.ok) {
      return consumeSSE(response, extractOpenAIText, onChunk);
    }
    lastErr = await readApiError(response, model, provider);
    const unsupported = /response_format|json_object|temperature|not supported|unsupported/i.test(lastErr.apiMsg);
    if (lastErr.status !== 400 || !unsupported) break;
  }
  if (lastErr?.detail) throw new Error(lastErr.detail);
  throw lastErr || new Error("No se pudo obtener respuesta del proveedor.");
}

async function callOpenRouterBackend(model, question, docs, onChunk) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, question, docs }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `OpenRouter respondió con HTTP ${response.status}.`);

  const text = String(data.text || "");
  if (text && onChunk) onChunk(text, text);
  return text;
}

async function loadFreeOpenRouterModels() {
  try {
    const response = await fetch("/api/models", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    openRouterModels = Array.isArray(data.models) ? data.models : [];
  } catch (error) {
    openRouterModels = [];
    console.warn("No se pudo cargar el catálogo gratuito:", error);
  }
}

async function askAI(question, docs, { onAttempt, onChunk } = {}) {
  const provider = getProvider();
  const apiKey = getApiKey(provider.id);
  if (!apiKey) {
    throw new Error(`No has configurado tu API key de ${provider.name}. Abre Configurar API e ingresa tu clave.`);
  }
  if (!Array.isArray(docs) || docs.length === 0) {
    throw new Error("El catálogo de documentos está vacío o no pudo cargarse. Verifica data/docs.json o abre el proyecto con un servidor local.");
  }

  const agent = getAgent();
  const jsonInstructions = `
Responde ÚNICAMENTE utilizando la información del siguiente catálogo de documentos.
Si la respuesta NO está claramente respaldada por los documentos, responde con "found": false y "sourceId": null.
No inventes información ni enlaces.

Devuelve SOLO un JSON válido con esta estructura exacta:
{
  "found": true,
  "title": "Título breve de la respuesta",
  "answer": "Respuesta clara y concisa basada en el documento",
  "sourceId": "id_del_documento_usado"
}
`.trim();
  const systemPrompt = `${agent.prompt}\n${jsonInstructions}`;
  const userContent = `
DOCUMENTOS DISPONIBLES:
${JSON.stringify(docs)}

PREGUNTA DEL USUARIO:
${question}
`.trim();

  const configured = getModel(provider);
  const models = provider.type === "gemini"
    ? [configured, ...provider.models.map((m) => m.id).filter((m) => m !== configured && !DEPRECATED_MODELS.has(m))]
    : provider.id === "openrouter"
      ? openRouterModels.map((m) => m.id)
      : [configured];

  let lastError = null;
  const attempted = [];

  for (const model of models) {
    try {
      if (onAttempt) onAttempt(model);
      const text = provider.id === "openrouter"
        ? await callOpenRouterBackend(model, question, docs, onChunk)
        : provider.type === "gemini"
          ? await callGeminiStream(model, apiKey, `${systemPrompt}\n\n${userContent}`, onChunk)
          : await callOpenAIStream(provider, model, apiKey, systemPrompt, userContent, onChunk);
      const parsed = parseAIJSON(text);
      return { ...parsed, _provider: provider.id, _model: model, _agent: agent.id };
    } catch (err) {
      lastError = err;
      const label = err instanceof Error ? err.message : (err?.detail || err?.message || String(err));
      attempted.push(`${model}: ${label}`);

      // Credenciales / permisos: no seguir probando modelos.
      if (/api key|unauthorized|invalid|permission|403|401/i.test(label)) break;
      // Modelo no disponible o pico de demanda: probar el siguiente.
      if (provider.type === "gemini" && /\b(404|429|500|502|503|504)\b/i.test(label)) continue;
      break;
    }
  }

  const tried = attempted.length ? ` Intentos: ${attempted.join(" | ")}` : "";
  throw new Error((lastError?.message || "No se pudo obtener respuesta del modelo.") + tried);
}

// Extrae un campo string de un JSON todavía incompleto (para mostrarlo mientras llega).
function extractPartialField(buffer, field) {
  const match = new RegExp(`"${field}"\\s*:\\s*"`).exec(buffer);
  if (!match) return "";
  let out = "";
  for (let i = match.index + match[0].length; i < buffer.length; i++) {
    const ch = buffer[i];
    if (ch === '"') break;
    if (ch === "\\") {
      const next = buffer[i + 1];
      if (next === undefined) break;
      out += next === "n" ? "\n" : next;
      i++;
      continue;
    }
    out += ch;
  }
  return out;
}

// ---------- UI ----------
function refreshApiStatus() {
  const provider = getProvider();
  const hasKey = !!getApiKey(provider.id);
  const status = $("api-status");
  const text = $("api-status-text");
  const badge = $("connection-badge");
  const hint = $("composer-key-hint");
  const agent = getAgent();

  status.classList.toggle("ok", hasKey);
  if (provider.id === "openrouter") {
    const configured = openRouterModels.length > 0;
    status.classList.toggle("ok", configured);
    if (configured) {
      text.textContent = `OpenRouter listo. Modelos gratuitos verificados · Modelo: ${getModel(provider)} · Agente: ${agent.name}`;
      badge.textContent = "Backend OpenRouter listo";
      badge.classList.add("ok");
      hint.textContent = "OpenRouter · Modelos :free verificados";
    } else {
      text.textContent = "OpenRouter pendiente: configura OPENROUTER_API_KEY en el servidor.";
      badge.textContent = "API no configurada";
      badge.classList.remove("ok");
      hint.textContent = "OPENROUTER_API_KEY requerida en servidor";
    }
  } else if (hasKey) {
    const source = getActiveKeySource(provider.id) === "env" ? " · clave inyectada desde .env" : "";
    text.textContent = `API configurada. Proveedor: ${provider.name} · Modelo: ${getModel(provider)} · Agente: ${agent.name}${source}`;
    badge.textContent = "API configurada";
    badge.classList.add("ok");
    hint.textContent = `${provider.name} · Streaming activo`;
  } else {
    text.textContent = `API no configurada. Ingresa tu clave de ${provider.name} para activar las respuestas.`;
    badge.textContent = "Sin conexión API";
    badge.classList.remove("ok");
    hint.textContent = "API key requerida";
  }
}

function refreshAgentUI() {
  const agent = getAgent();
  $("active-agent-name").textContent = agent.name;
  $("active-agent-role").textContent = agent.role;
  $("active-agent-icon").textContent = agent.icon;
  document.querySelectorAll("[data-agent-id]").forEach((el) => {
    const active = el.getAttribute("data-agent-id") === agent.id;
    el.classList.toggle("active", active);
    if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", String(active));
  });
  const sel = $("agent-select");
  if (sel && sel.value !== agent.id) sel.value = agent.id;
}

function setBusy(value) {
  busy = value;
  questionInput.disabled = value;
  sendBtn.disabled = value;
  questionInput.placeholder = value ? "Generando respuesta…" : "Escribe tu pregunta aquí...";
  if (!value) questionInput.focus();
}

function scrollToBottom() {
  conversation.scrollTop = conversation.scrollHeight;
}

function renderWelcome() {
  conversation.innerHTML = `
    <div class="welcome">
      <div class="welcome-symbol">✳</div>
      <h2>Empieza una conversación</h2>
      <p>Puedo orientarte sobre procesos, fechas y documentos del equipo. Escribe una pregunta o prueba con este ejemplo.</p>
      <button class="example-chip" id="example-question" type="button">✦ ¿Cuándo es la sesión de IA?</button>
    </div>
  `;
  scrollToBottom();
}

function renderStreamStart(question, model = "") {
  conversation.innerHTML = `
    <div class="message">
      <div class="user-query">${escapeHTML(question)}</div>
      <article class="answer-box streaming" id="stream-box">
        <div class="answer-label" id="stream-label">● CONECTANDO CON ${escapeHTML(model || "EL MODELO")}…</div>
        <h2 class="answer-title" id="stream-title"></h2>
        <p class="answer-body"><span id="stream-text"></span><span class="stream-cursor">▋</span></p>
        <p class="uncertainty">Verifica siempre la información en el documento de referencia antes de tomar decisiones.</p>
      </article>
    </div>
  `;
  scrollToBottom();
}

function resetStream(model) {
  const label = $("stream-label");
  if (label) label.textContent = `● GENERANDO RESPUESTA CON ${model}…`;
  const title = $("stream-title");
  const text = $("stream-text");
  if (title) title.textContent = "";
  if (text) text.textContent = "";
  scrollToBottom();
}

function updateStream(buffer) {
  const label = $("stream-label");
  const title = $("stream-title");
  const text = $("stream-text");
  if (!label || !title || !text) return;
  label.textContent = "● GENERANDO RESPUESTA…";
  title.textContent = extractPartialField(buffer, "title");
  text.textContent = extractPartialField(buffer, "answer");
  scrollToBottom();
}

function renderFinal(question, result, doc) {
  const safeQuestion = escapeHTML(question);
  const safeTitle = escapeHTML(result.title || "Respuesta encontrada");
  const safeAnswer = escapeHTML(result.answer || "");
  const answerLabel = result._sourceType === "web"
    ? "● RESPUESTA CONSULTADA EN INTERNET"
    : result._sourceType === "manual"
      ? "● RESPUESTA APORTADA CON FUENTE"
      : "● RESPUESTA CON FUENTE VERIFICADA";
  const verificationNote = result._sourceType
    ? "Revisa la fuente y confirma que la información siga vigente."
    : "Verifica siempre la información en el documento de referencia antes de tomar decisiones.";
  const sources = Array.isArray(result._sources) && result._sources.length
    ? result._sources
    : [{ title: doc.titulo, url: doc.url, id: doc.id }];
  const sourceCards = sources.map((source) => {
    const title = escapeHTML(String(source.title || "Fuente consultada").slice(0, 160));
    const url = safeHttpUrl(source.url);
    const detail = source.id ? `ID de documento: ${escapeHTML(source.id)}` : "Fuente externa";
    return `
      <div class="source-card">
        <div>
          <span class="source-kicker">${result._sources ? "Fuente consultada" : "Documentación consultada"}</span>
          ${url
            ? `<a class="source-title" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`
            : `<span class="source-title">${title}</span>`}
          <span class="source-detail">${detail}</span>
        </div>
        <span class="source-tag">${result._sourceType === "manual" ? "Aporte verificado" : result._sources ? "Web" : "Referencia"}</span>
      </div>
    `;
  }).join("");

  conversation.innerHTML = `
    <div class="message">
      <div class="user-query">${safeQuestion}</div>
      <article class="answer-box">
        <div class="answer-label">${answerLabel}</div>
        <h2 class="answer-title">${safeTitle}</h2>
        <p class="answer-body">${safeAnswer}</p>
        <p class="uncertainty">${verificationNote}</p>
      </article>
      ${sourceCards}
    </div>
  `;
  scrollToBottom();
}

function renderError(question, detailMessage = "", { learning = false } = {}) {
  const safeQuestion = escapeHTML(question);
  const safeDetail = escapeHTML(detailMessage);
  const searchUrl = `https://duckduckgo.com/?q=${encodeURIComponent(question)}`;
  conversation.innerHTML = `
    <div class="message">
      <div class="user-query">${safeQuestion}</div>
      <div class="error-box">
        <div class="error-symbol">?</div>
        <h2>No tengo información suficiente para responder</h2>
        <p>Tu pregunta fue recibida, pero no encontré respaldo en la documentación disponible o ocurrió un problema al consultar el servicio. Prefiero no inventar datos.</p>
        ${safeDetail ? `<p class="error-detail">Detalle técnico: ${safeDetail}</p>` : ""}
        ${learning ? `
          <p class="learning-status" id="learning-status" role="status">Consultando la búsqueda pública gratuita para futuras preguntas…</p>
          <p class="learning-search"><a href="${searchUrl}" target="_blank" rel="noopener noreferrer">Buscar esta pregunta en DuckDuckGo ↗</a></p>
          <details class="learning-form">
            <summary>Aportar una respuesta verificada</summary>
            <form data-action="save-learning">
              <input type="hidden" name="question" value="${safeQuestion}">
              <label>
                <span>Respuesta</span>
                <textarea name="answer" required maxlength="3000" rows="4" placeholder="Escribe la información verificada"></textarea>
              </label>
              <label>
                <span>Fuente pública (URL)</span>
                <input name="sourceUrl" type="url" required maxlength="1000" placeholder="https://...">
              </label>
              <label>
                <span>Nombre de la fuente (opcional)</span>
                <input name="sourceTitle" type="text" maxlength="160" placeholder="Nombre del sitio o documento">
              </label>
              <button class="btn btn-primary" type="submit">Guardar para próximas preguntas</button>
            </form>
          </details>
        ` : ""}
        <div class="error-actions">
          <button class="btn btn-primary" data-action="retry" type="button">↻ Reintentar</button>
          <button class="btn btn-secondary" data-action="rephrase" type="button">✎ Reformular pregunta</button>
          <a class="btn btn-secondary" href="mailto:soporte@institucion.edu?subject=Ayuda%20con%20NEXUS%20AI">Hablar con una persona ↗</a>
        </div>
      </div>
    </div>
  `;
  scrollToBottom();
}

function updateLearningStatus(question, message) {
  if (normalizeQuestion(lastQuestion) !== normalizeQuestion(question)) return;
  const status = $("learning-status");
  if (status) status.textContent = message;
}

async function researchForLater(question) {
  try {
    const response = await fetch("/api/research", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `La búsqueda pública respondió con HTTP ${response.status}.`);

    const sources = Array.isArray(data.sources)
      ? data.sources
        .map((source) => ({ title: String(source.title || "Fuente web"), url: safeHttpUrl(source.url) }))
        .filter((source) => source.url)
      : [];
    if (data.found && typeof data.answer === "string" && data.answer.trim() && sources.length) {
      saveLearnedAnswer({
        question,
        title: "Respuesta consultada en la web",
        answer: data.answer.trim(),
        sources,
        source: "web",
        createdAt: Date.now(),
      });
      updateLearningStatus(question, "Encontré una respuesta y la guardé con su fuente. Vuelve a preguntar para consultarla.");
      return;
    }

    savePendingQuestion(question);
    updateLearningStatus(question, "La búsqueda gratuita no encontró una respuesta con fuente clara. La pregunta quedó pendiente; puedes aportar información verificada abajo.");
  } catch (error) {
    console.error("No se pudo completar la consulta web gratuita:", error);
    try {
      savePendingQuestion(question);
      updateLearningStatus(question, "No fue posible consultar la búsqueda gratuita. La pregunta quedó pendiente; puedes aportar información verificada abajo.");
    } catch (storageError) {
      console.error("No se pudo guardar la pregunta pendiente:", storageError);
      updateLearningStatus(question, "No fue posible consultar ni guardar la pregunta. Puedes buscarla manualmente en DuckDuckGo.");
    }
  }
}

// ---------- Consulta principal ----------
async function runQuery(question) {
  if (busy) return;
  lastQuestion = question;
  setBusy(true);
  renderStreamStart(question, getModel());

  try {
    if (!docsCatalog.length) await loadDocs();
    const learnedAnswer = getLearnedAnswer(question);
    if (learnedAnswer) {
      renderFinal(question, {
        title: learnedAnswer.title,
        answer: learnedAnswer.answer,
        _sources: learnedAnswer.sources,
        _sourceType: learnedAnswer.source,
      }, learnedAnswerAsDoc(learnedAnswer));
      return;
    }
    if (getProvider().id === "openrouter" && openRouterModels.length === 0) {
      throw new Error("OpenRouter no está listo. Configura OPENROUTER_API_KEY en el servidor y reinicia la aplicación.");
    }
    if (getProvider().id !== "openrouter" && !getApiKey()) {
      openSettings();
      throw new Error(`No has configurado tu API key de ${getProvider().name}. Ingresa tu clave en Configurar API.`);
    }

    const documents = [...docsCatalog, ...getRelatedLearnedAnswers(question).map(learnedAnswerAsDoc)];
    const result = await askAI(question, documents, {
      onAttempt: (model) => resetStream(model),
      onChunk: (full) => updateStream(full),
    });
    const matchedDoc = documents.find((item) => item.id === result?.sourceId);

    if (result?.found && result?.answer && matchedDoc) {
      renderFinal(question, result, matchedDoc);
    } else {
      savePendingQuestion(question);
      renderError(question, "", { learning: true });
      void researchForLater(question);
    }
  } catch (err) {
    console.error(err);
    renderError(question, err?.message || "Error al conectar con la API.");
  } finally {
    setBusy(false);
  }
}

function submitQuestion() {
  const question = questionInput.value.trim();
  if (!question || busy) {
    questionInput.focus();
    return;
  }
  questionInput.value = "";
  runQuery(question);
}

// ---------- Configuración ----------
function renderProviderOptions() {
  const select = $("provider-select");
  if (!select) return;
  select.innerHTML = Object.values(PROVIDERS)
    .map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`)
    .join("");
  select.value = getProvider().id;
  applyProviderUI(getProvider());
}

function applyProviderUI(provider) {
  const fromEnv = getActiveKeySource(provider.id) === "env";
  $("api-key-label").textContent = provider.keyLabel + (fromEnv ? " (inyectada desde .env)" : "");
  $("api-key-input").placeholder = provider.placeholder;
  const link = $("provider-docs-link");
  link.href = provider.docs;
  link.textContent = `Obtener API key de ${provider.name} ↗`;
  $("base-url-wrap").classList.toggle("hidden", provider.id !== "custom");
  if (provider.id === "custom") $("base-url-input").value = getBaseUrl();
  const isServerManaged = provider.id === "openrouter";
  $("api-key-input").disabled = isServerManaged;
  $("api-key-input").value = isServerManaged ? "Gestionada por el servidor" : getApiKey(provider.id);
  $("api-key-input").placeholder = isServerManaged ? "No agregar la clave aquí" : provider.placeholder;
  $("api-key-label").textContent = isServerManaged
    ? "API Key gestionada por el servidor (no visible en el navegador)"
    : provider.keyLabel;
  renderModelOptions(provider);
}

function renderModelOptions(provider = getProvider()) {
  const select = $("model-select");
  if (!select) return;
  const current = getModel(provider);
  if (provider.id === "openrouter") {
    if (openRouterModels.length === 0) {
      select.innerHTML = '<option value="">Sin modelos gratuitos disponibles</option>';
      $("model-custom-wrap").classList.add("hidden");
      return;
    }
    select.innerHTML = openRouterModels.map((model) =>
      `<option value="${escapeHTML(model.id)}">${escapeHTML(model.name)} — entrada/salida $0</option>`
    ).join("");
    if (openRouterModels.some((model) => model.id === current)) select.value = current;
    else select.value = openRouterModels[0].id;
    $("model-custom-wrap").classList.add("hidden");
    return;
  }
  const hasCustom = !provider.models.some((m) => m.id === current);
  select.innerHTML = [
    ...provider.models.map((m) => `<option value="${escapeHTML(m.id)}">${escapeHTML(m.label)} — ${escapeHTML(m.note)}</option>`),
    `<option value="__custom__">Modelo personalizado...</option>`,
  ].join("");
  if (hasCustom) {
    select.value = "__custom__";
    $("model-custom-wrap").classList.remove("hidden");
    $("model-custom-input").value = current;
  } else {
    select.value = current;
    $("model-custom-wrap").classList.add("hidden");
    $("model-custom-input").value = "";
  }
}

function renderAgentOptions() {
  const select = $("agent-select");
  if (select) {
    select.innerHTML = AGENTS.map((a) => `<option value="${escapeHTML(a.id)}">${escapeHTML(a.name)} — ${escapeHTML(a.role)}</option>`).join("");
    select.value = getAgent().id;
  }
  const chips = $("agent-chips");
  if (chips) {
    chips.innerHTML = AGENTS.map((a) => `
      <button type="button" class="agent-chip" data-agent-id="${escapeHTML(a.id)}" aria-pressed="${a.id === getAgent().id}">
        <span class="agent-chip-icon">${escapeHTML(a.icon)}</span>
        <span class="agent-chip-name">${escapeHTML(a.name)}</span>
      </button>
    `).join("");
  }
}

function openSettings() {
  renderProviderOptions();
  renderModelOptions(getProvider());
  renderAgentOptions();
  $("settings-modal").showModal();
}

// ---------- Eventos ----------
function bindEvents() {
  form.addEventListener("submit", (e) => { e.preventDefault(); submitQuestion(); });

  conversation.addEventListener("submit", (event) => {
    const learningForm = event.target.closest("[data-action='save-learning']");
    if (!learningForm) return;
    event.preventDefault();

    const formData = new FormData(learningForm);
    const question = String(formData.get("question") || "").trim();
    const answer = String(formData.get("answer") || "").trim();
    const sourceUrl = safeHttpUrl(formData.get("sourceUrl"));
    if (!question || !answer || !sourceUrl) {
      updateLearningStatus(question, "Agrega una respuesta y una URL pública válida (http o https).");
      return;
    }

    const sourceTitle = String(formData.get("sourceTitle") || "").trim() || new URL(sourceUrl).hostname;
    try {
      const entry = {
        question,
        title: "Respuesta agregada manualmente",
        answer,
        sources: [{ title: sourceTitle, url: sourceUrl }],
        source: "manual",
        createdAt: Date.now(),
      };
      saveLearnedAnswer(entry);
      renderFinal(question, {
        title: entry.title,
        answer: entry.answer,
        _sources: entry.sources,
        _sourceType: entry.source,
      }, learnedAnswerAsDoc(entry));
    } catch (error) {
      console.error("No se pudo guardar la respuesta verificada:", error);
      updateLearningStatus(question, "No se pudo guardar la respuesta en este navegador. Revisa el almacenamiento disponible e inténtalo de nuevo.");
    }
  });

  // Delegación para los botones que se crean dinámicamente dentro del chat.
  conversation.addEventListener("click", (e) => {
    if (e.target.closest("[data-action='retry']")) {
      runQuery(lastQuestion);
      return;
    }
    if (e.target.closest("[data-action='rephrase']")) {
      questionInput.value = lastQuestion;
      questionInput.focus();
      questionInput.select();
      return;
    }
    if (e.target.closest("#example-question")) {
      questionInput.value = "¿Cuándo es la sesión de IA?";
      submitQuestion();
    }
  });

  $("agent-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-agent-id]");
    if (!chip) return;
    setAgent(chip.getAttribute("data-agent-id"));
    refreshAgentUI();
    refreshApiStatus();
  });

  $("open-settings-btn").addEventListener("click", openSettings);
  $("inline-settings-btn").addEventListener("click", openSettings);
  $("provider-select").addEventListener("change", (e) => {
    applyProviderUI(PROVIDERS[e.target.value] || PROVIDERS[DEFAULT_PROVIDER]);
  });
  $("model-select").addEventListener("change", (e) => {
    const custom = e.target.value === "__custom__";
    $("model-custom-wrap").classList.toggle("hidden", !custom);
    if (custom) $("model-custom-input").focus();
  });
  $("clear-key-btn").addEventListener("click", () => {
    const provider = PROVIDERS[$("provider-select").value] || getProvider();
    const keys = getApiKeys();
    delete keys[provider.id];
    saveJSON(STORAGE_KEYS.apiKeys, keys);
    localStorage.removeItem(STORAGE_KEYS.apiKey); // legacy
    setInjectedDisabled(provider.id, true); // evita que la clave de .env reaparezca
    setModel(provider.id, provider.defaultModel);
    $("api-key-input").value = "";
    renderModelOptions(provider);
    refreshApiStatus();
  });
  $("settings-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const submitter = e.submitter;
    if (submitter && submitter.value === "cancel") {
      $("settings-modal").close();
      return;
    }
    const provider = setProvider($("provider-select").value);
    if (provider.id !== "openrouter") {
      const key = $("api-key-input").value.trim().replace(/\s+/g, "");
      const keys = getApiKeys();
      if (key) {
        keys[provider.id] = key;
        setInjectedDisabled(provider.id, false);
      } else {
        delete keys[provider.id];
        setInjectedDisabled(provider.id, true);
      }
      saveJSON(STORAGE_KEYS.apiKeys, keys);
    }

    const selectedModel = $("model-select").value;
    const model = selectedModel === "__custom__"
      ? ($("model-custom-input").value.trim() || provider.defaultModel)
      : selectedModel;
    setModel(provider.id, model);
    if (provider.id === "custom") {
      localStorage.setItem(STORAGE_KEYS.baseUrl, $("base-url-input").value.trim());
    }
    setAgent($("agent-select").value);
    refreshApiStatus();
    refreshAgentUI();
    $("settings-modal").close();
  });
}

// ---------- Init ----------
async function init() {
  bindEvents();
  renderProviderOptions();
  renderAgentOptions();
  refreshAgentUI();
  refreshApiStatus();
  await Promise.all([loadDocs(), loadFreeOpenRouterModels()]);
  renderProviderOptions();
  refreshApiStatus();
  renderWelcome();
}

init();
