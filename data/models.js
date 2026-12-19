/* NEXUS AI - data/models.js
 * Catálogo único de modelos compartido por el chat (index.html) y la
 * calculadora (calculadora.html). Define window.NEXUS_CATALOG.
 *
 * - id / label / note: consumidos por js/app.js (selector del chat).
 * - input / output: tarifas de REFERENCIA en USD por millón de tokens.
 * - context / maxOutput / tps: ventana, techo de salida y rendimiento de
 *   referencia, usados por js/calculadora.js.
 *
 * Las tarifas son estimaciones de referencia: verifica siempre el precio
 * real en el proveedor antes de presupuestar.
 */
window.NEXUS_CATALOG = {
  providers: {
    gemini: {
      name: "Google Gemini",
      docs: "https://aistudio.google.com/app/apikey",
      defaultModel: "gemini-3.1-flash-lite",
      models: [
        { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite", note: "Estable · recomendado", input: 0.15, output: 0.6, context: 1000000, maxOutput: 65536, tps: 150 },
        { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", note: "Alternativa · puede estar saturado", input: 0.3, output: 2.5, context: 1000000, maxOutput: 65536, tps: 120 },
        { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "Nuevo · equilibrado", input: 0.5, output: 3, context: 1000000, maxOutput: 65536, tps: 110 },
        { id: "gemini-4-argon", label: "Gemini 4 Argon", note: "Rápido y eficiente", input: 0.25, output: 1.5, context: 1000000, maxOutput: 65536, tps: 140 },
        { id: "gemini-4-carbon", label: "Gemini 4 Carbon", note: "Razonamiento avanzado", input: 1.25, output: 10, context: 2000000, maxOutput: 65536, tps: 60 },
        { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash", note: "Estable anterior", input: 0.3, output: 2.5, context: 1000000, maxOutput: 65536, tps: 120 },
        { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", note: "Económico", input: 0.1, output: 0.4, context: 1000000, maxOutput: 65536, tps: 160 },
      ],
    },
    openrouter: {
      name: "OpenRouter",
      docs: "https://openrouter.ai/keys",
      defaultModel: "openai/gpt-5.4-mini",
      models: [
        { id: "openai/gpt-5.4-mini", label: "GPT-5.4 mini", note: "Recomendado · equilibrado", input: 0, output: 0, context: 400000, maxOutput: 128000, tps: 100 },
        { id: "openai/gpt-5.4-nano", label: "GPT-5.4 nano", note: "Económico", input: 0, output: 0, context: 400000, maxOutput: 128000, tps: 120 },
        { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", note: "Vía OpenRouter", input: 0, output: 0, context: 1000000, maxOutput: 65536, tps: 120 },
        { id: "google/gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "Vía OpenRouter", input: 0, output: 0, context: 1000000, maxOutput: 65536, tps: 110 },
        { id: "anthropic/claude-haiku-5-5", label: "Claude Haiku 5.5", note: "Rápido y barato", input: 0, output: 0, context: 200000, maxOutput: 64000, tps: 90 },
        { id: "deepseek/deepseek-v4.1-flash-1017", label: "DeepSeek V4.1 Flash", note: "Muy económico", input: 0, output: 0, context: 128000, maxOutput: 32768, tps: 90 },
        { id: "qwen/qwen3.8-flash", label: "Qwen 3.8 Flash", note: "Alternativa abierta", input: 0, output: 0, context: 256000, maxOutput: 32768, tps: 100 },
        { id: "openai/gpt-4o-mini", label: "GPT-4o mini", note: "Clásico · estable", input: 0, output: 0, context: 128000, maxOutput: 16384, tps: 110 },
      ],
    },
    deepseek: {
      name: "DeepSeek",
      docs: "https://platform.deepseek.com/api-keys",
      defaultModel: "deepseek-v4-flash",
      models: [
        { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash", note: "Rápido · recomendado", input: 0.27, output: 1.1, context: 128000, maxOutput: 32768, tps: 90 },
        { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", note: "Razonamiento avanzado", input: 0.55, output: 2.19, context: 128000, maxOutput: 65536, tps: 60 },
        { id: "deepseek-chat", label: "DeepSeek Chat (alias)", note: "Compatibilidad · modo estándar", input: 0.27, output: 1.1, context: 64000, maxOutput: 8192, tps: 90 },
        { id: "deepseek-reasoner", label: "DeepSeek Reasoner (alias)", note: "Compatibilidad · pensamiento", input: 0.55, output: 2.19, context: 64000, maxOutput: 32768, tps: 40 },
      ],
    },
    groq: {
      name: "Groq",
      docs: "https://console.groq.com/keys",
      defaultModel: "openai/gpt-oss-120b",
      models: [
        { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", note: "Producción · recomendado", input: 0.15, output: 0.6, context: 131072, maxOutput: 32768, tps: 500 },
        { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B", note: "Muy rápido", input: 0.1, output: 0.5, context: 131072, maxOutput: 32768, tps: 700 },
        { id: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B", note: "Preview · rápido", input: 0.2, output: 0.6, context: 131072, maxOutput: 32768, tps: 450 },
      ],
    },
    mistral: {
      name: "Mistral AI",
      docs: "https://console.mistral.ai/api-keys/",
      defaultModel: "mistral-small-2603",
      models: [
        { id: "mistral-small-2603", label: "Mistral Small 4", note: "Recomendado · económico", input: 0.1, output: 0.3, context: 128000, maxOutput: 32768, tps: 150 },
        { id: "mistral-large-4", label: "Mistral Large 4", note: "Alta calidad · 1M contexto", input: 2, output: 6, context: 1000000, maxOutput: 131072, tps: 60 },
        { id: "mistral-medium-2604", label: "Mistral Medium 3.5", note: "Equilibrado", input: 0.4, output: 2, context: 128000, maxOutput: 32768, tps: 100 },
        { id: "ministral-8b-2512", label: "Ministral 3 8B", note: "Ligero", input: 0.1, output: 0.1, context: 128000, maxOutput: 32768, tps: 200 },
      ],
    },
    custom: {
      name: "OpenAI compatible (personalizado)",
      docs: "https://platform.openai.com/api-keys",
      defaultModel: "gpt-4o-mini",
      models: [
        { id: "gpt-4o-mini", label: "gpt-4o-mini", note: "Modelo genérico", input: 0.15, output: 0.6, context: 128000, maxOutput: 16384, tps: 100 },
        { id: "gpt-5-mini", label: "gpt-5-mini", note: "Modelo genérico", input: 0.25, output: 2, context: 400000, maxOutput: 128000, tps: 110 },
      ],
    },
  },
};
