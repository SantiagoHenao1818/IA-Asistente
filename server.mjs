import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { OpenRouter } from "@openrouter/sdk";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8000);

function loadEnv() {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const normalized = line.replace(/^export\s+/, "");
    const separator = normalized.indexOf("=");
    if (separator < 0) continue;
    const name = normalized.slice(0, separator).trim();
    let value = normalized.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[name]) process.env[name] = value;
  }
}

loadEnv();

function getOpenRouter() {
  return new OpenRouter({
    apiKey: process.env.OPENROUTER_API_KEY || "",
    httpReferer: process.env.OPENROUTER_HTTP_REFERER || "http://127.0.0.1:8000",
    appTitle: "NEXUS AI",
  });
}

function isFreeTextModel(model) {
  if (!model.id?.endsWith(":free")) return false;
  const prompt = Number(model.pricing?.prompt ?? "1");
  const completion = Number(model.pricing?.completion ?? "1");
  const request = Number(model.pricing?.request ?? "0");
  return prompt === 0 && completion === 0 && request === 0;
}

async function getFreeModels() {
  const openRouter = getOpenRouter();
  const page = await openRouter.models.list({
    limit: 1000,
    outputModalities: "text",
    endpoints: "/api/v1/chat/completions",
    maxPrice: 0,
    sort: "newest",
  });

  const rows = [];
  for await (const entry of page) {
    const data = entry?.result?.data;
    if (Array.isArray(data)) rows.push(...data);
  }

  return rows.filter(isFreeTextModel).map((model) => ({
    id: model.id,
    name: model.name,
    contextLength: model.contextLength,
    promptPrice: model.pricing?.prompt,
    completionPrice: model.pricing?.completion,
  }));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  if (!body) return {};
  return JSON.parse(body);
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

function collectSearchTopics(topics, sources = []) {
  for (const topic of topics) {
    if (topic?.Topics) collectSearchTopics(topic.Topics, sources);
    if (typeof topic?.Text !== "string" || typeof topic?.FirstURL !== "string") continue;
    try {
      const url = new URL(topic.FirstURL);
      if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
        sources.push({ title: topic.Text, url: url.href });
      }
    } catch {
      continue;
    }
  }
  return sources;
}

async function searchFreeWeb(question) {
  const searchUrl = new URL("https://api.duckduckgo.com/");
  searchUrl.search = new URLSearchParams({
    q: question,
    format: "json",
    no_html: "1",
    skip_disambig: "1",
  }).toString();

  const response = await fetch(searchUrl, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`DuckDuckGo respondió con HTTP ${response.status}.`);
  const data = await response.json();
  const answer = String(data.AbstractText || data.Answer || "").trim();
  const sources = [];
  const topicSources = collectSearchTopics(Array.isArray(data.RelatedTopics) ? data.RelatedTopics : []);

  if (answer && typeof (data.AbstractURL || data.AnswerURL) === "string") {
    try {
      const url = new URL(data.AbstractURL || data.AnswerURL);
      if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
        sources.push({ title: String(data.AbstractSource || data.AnswerType || "DuckDuckGo"), url: url.href });
      }
    } catch {
      // Si la respuesta directa no trae una fuente válida, se usarán los resultados relacionados.
    }
  }

  topicSources.forEach((source) => {
    if (!sources.some((item) => item.url === source.url)) sources.push(source);
  });

  const topicAnswer = topicSources.slice(0, 3).map((item) => item.title);
  const usefulAnswer = answer || topicAnswer.join("\n");
  return {
    found: Boolean(usefulAnswer && sources.length),
    answer: usefulAnswer,
    sources: sources.slice(0, 3),
  };
}

function errorMessage(error) {
  const message = error?.message || String(error);
  if (/402|payment|required|credit/i.test(message)) {
    return { status: 402, message: "No hay créditos disponibles en OpenRouter. Revisa los límites o agrega crédito." };
  }
  if (/429|rate|quota|limit/i.test(message)) {
    return { status: 429, message: "OpenRouter alcanzó un límite de solicitudes. Espera un momento y reintenta." };
  }
  if (/404|no endpoints|model.*not available|unavailable/i.test(message)) {
    return { status: 404, message: "El modelo gratuito no está disponible. Selecciona otra variante :free." };
  }
  if (/401|403|api key|unauthorized/i.test(message)) {
    return { status: 401, message: "La API key de OpenRouter no es válida o no está configurada." };
  }
  return { status: 502, message: "No fue posible conectar con OpenRouter. Revisa tu conexión e inténtalo de nuevo." };
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host || "127.0.0.1"}`);

    if (request.method === "POST" && url.pathname === "/api/research") {
      const body = await readJson(request);
      const question = String(body?.question || "").trim();
      if (!question || question.length > 500) {
        sendJson(response, 400, { error: "La pregunta debe tener entre 1 y 500 caracteres." });
        return;
      }

      try {
        sendJson(response, 200, await searchFreeWeb(question));
      } catch (error) {
        console.error("No se pudo consultar DuckDuckGo:", error);
        sendJson(response, 502, { error: "No se pudo consultar la búsqueda pública gratuita. Puedes aportar una respuesta con una fuente verificable." });
      }
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/models") {
      if (!process.env.OPENROUTER_API_KEY) {
        sendJson(response, 503, { models: [], error: "Configura OPENROUTER_API_KEY en el servidor." });
        return;
      }
      try {
        const models = await getFreeModels();
        sendJson(response, 200, { models });
      } catch (error) {
        const mapped = errorMessage(error);
        sendJson(response, mapped.status, { models: [], error: mapped.message });
      }
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/chat") {
      if (!process.env.OPENROUTER_API_KEY) {
        sendJson(response, 503, { error: "Configura OPENROUTER_API_KEY en el servidor antes de enviar preguntas." });
        return;
      }

      const body = await readJson(request);
      const model = String(body.model || "").trim();
      const question = String(body.question || "").trim();
      const docs = Array.isArray(body.docs) ? body.docs : [];
      if (!model.endsWith(":free") || !question) {
        sendJson(response, 400, { error: "Debes seleccionar una variante :free y escribir una pregunta." });
        return;
      }

      try {
        const catalog = await getFreeModels();
        const allowed = catalog.find((item) => item.id === model);
        if (!allowed) {
          sendJson(response, 404, { error: "El modelo seleccionado no es gratuito, no admite chat de texto o dejó de estar disponible." });
          return;
        }

        const openRouter = getOpenRouter();
        const result = await openRouter.chat.send({
          chatRequest: {
            model,
            stream: false,
            responseFormat: { type: "json_object" },
            messages: [
              {
                role: "system",
                content: `Responde en español usando únicamente el catálogo de documentos proporcionado. Devuelve SOLO JSON con: {"found": boolean, "title": string, "answer": string, "sourceId": string|null}. Si no hay respaldo claro: {"found": false, "title": "Información no encontrada", "answer": "No encontré respaldo en los documentos disponibles.", "sourceId": null}`,
              },
              {
                role: "user",
                content: `DOCUMENTOS:\n${JSON.stringify(docs)}\n\nPREGUNTA:\n${question}`,
              },
            ],
          },
        });

        const content = result?.choices?.[0]?.message?.content;
        const text = Array.isArray(content) ? content.map((item) => item?.text || "").join("") : String(content || "");
        sendJson(response, 200, { model: result.model || model, text });
      } catch (error) {
        const mapped = errorMessage(error);
        sendJson(response, mapped.status, { error: mapped.message });
      }
      return;
    }

    let filePath = path.join(root, url.pathname === "/" ? "index.html" : url.pathname.slice(1));
    if (!filePath.startsWith(root)) {
      sendJson(response, 403, { error: "Ruta no permitida." });
      return;
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(root, "index.html");
    }
    const content = fs.readFileSync(filePath);
    response.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream" });
    response.end(content);
  } catch (error) {
    const mapped = errorMessage(error);
    sendJson(response, mapped.status, { error: mapped.message });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`NEXUS AI disponible en http://127.0.0.1:${port}`);
});
