# AGENTS.md — Contexto del proyecto NEXUS AI

> Documento de contexto para agentes de IA y desarrolladores que se integren al repositorio.
> Generado a partir del análisis del código y la documentación existente (18 de diciembre de 2026).
> **No describe cambios futuros.** Si el código cambia, este archivo debe actualizarse.

---

## 1. Objetivo del proyecto

**NEXUS AI** es un asistente web conversacional (prototipo educativo del programa Riwi) que responde preguntas sobre la documentación interna del equipo —horarios, entregables, normativa, soporte— mostrando siempre la **fuente documental verificable** y admitiendo explícitamente cuando no tiene respaldo.

Nació como una maqueta HTML/CSS y evolucionó a un cliente multi‑proveedor de IA con un backend mínimo para proteger la clave de OpenRouter. Prioriza la transparencia (avisos de límites, fuentes, estado de error honesto) sobre la cobertura.

---

## 2. Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | HTML5 + CSS3 + JavaScript Vanilla (sin frameworks, sin bundler) |
| Backend | Node.js 20 (`node:http`, ESM) en `server.mjs`, sin Express |
| Dependencia | `@openrouter/sdk ^1.5.151` (única dependencia de producción) |
| Datos | Catálogo JSON estático (`data/docs.json`) con respaldo en `data/docs.js` (`window.NEXUS_DOCS`) |
| Persistencia | `localStorage` (proveedor, claves, modelo, agente, respuestas aprendidas) + `.env` / `js/config.js` generado |
| Despliegue | Servidor Node local (`npm start`) o estático (`npm run start:static`); demo en GitHub Pages |

**Requisitos:** navegador moderno (`<dialog>`, `String.replaceAll`, optional chaining) y Node.js 20+ para el backend.

---

## 3. Estructura del repositorio

```
.
├── index.html               # Entrada del chat
├── calculadora.html         # Herramienta independiente de tokens/costos
├── server.mjs               # Servidor HTTP + APIs (/api/models, /api/chat, /api/research)
├── package.json             # Scripts y dependencia @openrouter/sdk
├── package-lock.json
├── .env.example             # Plantilla de variables de entorno (sin secretos)
├── .gitignore               # Ignora .env, js/config.js, node_modules/
├── css/
│   ├── style.css            # Tema oscuro sobrio + estilos del chat
│   └── calculadora.css      # Estilos de la calculadora
├── js/
│   ├── app.js               # Lógica principal del chat (proveedores, estados, RAG, streaming)
│   ├── calculadora.js       # Lógica de la calculadora
│   └── config.js            # GENERADO desde .env (ignorado por git; no existe por defecto)
├── data/
│   ├── docs.json            # Catálogo documental principal
│   ├── docs.js              # Copia de respaldo del catálogo (window.NEXUS_DOCS)
│   └── models.js            # Catálogo único de modelos: chat + calculadora (window.NEXUS_CATALOG)
├── scripts/
│   └── generate-config.js   # Genera js/config.js a partir de .env
├── README.md                # Documentación general (desactualizada, ver §8)
├── Bitacora.md              # Bitácora del proyecto y prompts
├── REGISTRO_CAMBIOS.md      # Registro histórico de cambios
├── ENTREGA_OPENROUTER.md    # Detalle de la integración OpenRouter
└── COMPARACION_MODELOS.md   # Comparación y elección de modelos
```

### Scripts disponibles

```bash
npm start          # node server.mjs → http://127.0.0.1:8000
npm run config     # genera js/config.js desde .env (expone claves al navegador)
npm run start:static  # python3 -m http.server 8000 (sin APIs del backend)
```

No existen scripts de `test`, `lint` ni `format`.

---

## 4. Arquitectura y flujo de datos

### 4.1 Arranque del frontend

1. `index.html` carga en orden:
   - `data/docs.js` → define `window.NEXUS_DOCS` (catálogo de respaldo).
   - `js/config.js` → define `window.NEXUS_CONFIG` (claves/modelos inyectados). **Puede no existir**; el código lo tolera.
   - `js/app.js` → lógica principal.
2. `app.js → init()`:
   - `bindEvents()`, `renderProviderOptions()`, `renderAgentOptions()`, `refreshAgentUI()`, `refreshApiStatus()`.
   - En paralelo: `loadDocs()` (fetch de `./data/docs.json`, fallback a `NEXUS_DOCS`) y `loadFreeOpenRouterModels()` (`GET /api/models`).
   - Renderiza el estado vacío (`renderWelcome`).

### 4.2 Flujo de una consulta (`runQuery`)

1. Bloquea la UI (`busy`) y muestra `renderStreamStart`.
2. Carga el catálogo si aún no está.
3. Busca en respuestas aprendidas (`getLearnedAnswer`); si existe, renderiza directamente.
4. Valida proveedor:
   - OpenRouter requiere catálogo cargado (`openRouterModels`).
   - Otros proveedores requieren API key (`getApiKey`); si falta, abre configuración.
5. Construye contexto: `docsCatalog` + respuestas aprendidas relacionadas (`getRelatedLearnedAnswers`).
6. `askAI()` enruta según proveedor (ver 4.3) y espera JSON estricto.
7. Si `found && answer && matchedDoc` → `renderFinal` con tarjeta de fuente.
8. Si no → `savePendingQuestion`, `renderError` y `researchForLater()` en segundo plano.
9. `finally`: libera la UI.

### 4.3 Enrutamiento por proveedor (`askAI`)

| Proveedor | Ruta | Notas |
|---|---|---|
| `gemini` | `callGeminiStream` (SSE) | Fallback a `generateContent` no‑streaming ante 429/503/504; reintento sin `responseMimeType` si 400. Prueba modelos alternativos de la lista. |
| `openrouter` | `callOpenRouterBackend` → `POST /api/chat` | Clave **solo en servidor**. El backend revalida que el modelo sea `:free`. |
| `deepseek`, `groq`, `mistral`, `custom` | `callOpenAIStream` | OpenAI‑compatible, streaming SSE; fallback si el proveedor rechaza `response_format`. `custom` usa URL base configurada. |

**Contrato JSON esperado del modelo:**

```json
{
  "found": true,
  "title": "Título breve",
  "answer": "Respuesta basada en el documento",
  "sourceId": "id_del_documento"
}
```

Si no hay respaldo: `found: false`, `sourceId: null`.

### 4.4 Flujo sin respaldo documental

1. `renderError` muestra “No tengo información suficiente”, detalle técnico opcional y acciones: reintentar, reformular, hablar con una persona.
2. `researchForLater()` → `POST /api/research` → DuckDuckGo Instant Answer API (máx. 500 caracteres).
3. Si hay respuesta + fuentes válidas: se guarda en `localStorage` (`nexus_learned_answers`, máx. 25) y se ofrece al repetir la pregunta.
4. Si no: queda pendiente (`nexus_pending_questions`) y el usuario puede aportar respuesta + URL verificable manualmente (también se guarda en `localStorage`).

### 4.5 Backend (`server.mjs`)

- `GET /api/models`: catálogo OpenRouter filtrado a IDs `:free` con `pricing.prompt`, `pricing.completion` y `pricing.request` iguales a 0.
- `POST /api/chat`: valida `model.endsWith(":free")`, revalida contra el catálogo gratuito y envía la pregunta + documentos con `responseFormat: json_object`.
- `POST /api/research`: búsqueda gratuita en DuckDuckGo; solo acepta URLs http/https sin credenciales.
- Servidor estático: sirve archivos bajo la raíz y hace fallback a `index.html`.
- Parser propio de `.env` (`loadEnv`): ignora comentarios, acepta `export`, quita comillas.
- Mapeo de errores: 401/402/404/429/502/503 con mensajes en español.

### 4.6 Configuración de proveedores y agentes

- **Proveedores** (`PROVIDERS` en `app.js`): `gemini` (por defecto), `openrouter`, `deepseek`, `groq`, `mistral`, `custom`.
- **Modelos:** `data/models.js` (`window.NEXUS_CATALOG`) es la **fuente única** de IDs, etiquetas, notas, tarifas de referencia (`input`/`output` USD por millón), ventana (`context`), techo de salida (`maxOutput`) y rendimiento (`tps`). `app.js` llama a `applyModelCatalog()` al cargar: si el catálogo existe, reemplaza `provider.models` y `provider.defaultModel`; si no, conserva las listas de respaldo. La calculadora lee el mismo archivo. **Al agregar un modelo, añadirlo solo en `data/models.js`.** La selección se guarda por proveedor en `localStorage` (`nexus_model_<provider>`); existe migración de `gemini-3.8-flash` a `gemini-3.1-flash-lite` y una lista `DEPRECATED_MODELS` que nunca se usa.
- **Claves:** OpenRouter es gestionada por el servidor (`"server-managed"`); el resto se guardan en `localStorage` o se inyectan desde `.env` vía `js/config.js`.
- **Agentes** (`AGENTS`): `nexus`, `research`, `support`, `summary`; cada uno aporta un `prompt` de sistema.

---

## 5. Convenciones de código

### JavaScript
- 2 espacios de indentación, punto y coma, comillas dobles.
- `camelCase` para funciones y variables; `UPPER_SNAKE_CASE` para constantes; `PascalCase` para constructores/clases (poco usado).
- Comentarios de sección: `// ---------- Nombre ----------`.
- Cabecera de archivo describiendo el propósito.
- Funciones pequeñas por responsabilidad: autenticación/configuración, DOM, búsqueda de contexto, llamadas a API.
- Uso de `for...of` para recorridos; `async/await` con `try/catch`.
- Manejo de errores con mensajes claros en español; nunca mostrar `[object Object]`.

### HTML/CSS
- HTML semántico, `aria-label`/`role` donde aplica, `lang="es"`.
- Clases en `kebab-case`.
- Tema oscuro sobrio mediante variables CSS en `:root` (`--bg`, `--surface`, `--border`, `--text`, `--muted`, `--purple`, `--green`, `--amber`, `--red`).
- Estados visuales con clases (`ok`, `hidden`, `active`, `streaming`, `bad`, `warn`).
- No romper la estructura de contenedores existente; los cambios visuales van en CSS.

### Seguridad en el DOM
- **Todo** contenido dinámico se escapa con `escapeHTML`.
- Las URLs se validan con `safeHttpUrl` (solo `http:`/`https:`, sin usuario/contraseña).
- Nunca interpolar datos de usuario directamente en `innerHTML`.

---

## 6. Reglas y restricciones clave

Estas reglas provienen de la documentación y de decisiones explícitas del proyecto. **Deben respetarse en todo cambio.**

1. **Nunca** subir claves al repositorio. `.env`, `js/config.js` y `node_modules/` están ignorados por git.
2. **OpenRouter:** la clave vive **solo en el servidor** (`OPENROUTER_API_KEY`). El navegador nunca la recibe ni la guarda.
3. **Solo modelos gratuitos** en OpenRouter: ID terminado en `:free` y precios de entrada/salida/request en 0. **Prohibido** usar modelos de pago como fallback automático.
4. **No inventar información ni enlaces.** Si no hay respaldo documental: `found: false` y mensaje de “no tengo información suficiente”.
5. **No dar asesoría legal ni médica**, no decidir notas/asistencia, no reemplazar a coordinación.
6. **No añadir autenticación, cuentas ni base de datos de usuarios** (decisión explícita; evita almacenar datos personales).
7. **No introducir frameworks pesados** (React, Tailwind, LangChain) ni procesos de compilación.
8. Mantener la **arquitectura de estados** (`empty`, `loading`, `answer`, `error`) y el **esqueleto HTML**; el rediseño se hace vía CSS.
9. Mantener el **tema oscuro sobrio** y la identidad visual existente.
10. La búsqueda web gratuita (DuckDuckGo) **no** debe usar la clave de OpenRouter ni llamar a un modelo de IA.
11. Todo texto de interfaz, error y documentación va **en español**.

---

## 7. Estado actual del repositorio

### Git
- Rama `main`. El historial completo está en GitHub.
- `REGISTRO_CAMBIOS.md` está desactualizado: afirma que solo existe un commit.

### Terminado y validado
- Chat con Gemini (streaming + fallback no‑streaming).
- Selector multi‑proveedor y multi‑modelo.
- Selector de agentes y sus prompts.
- Tarjeta de fuente documental y estados de UI.
- Búsqueda DuckDuckGo y aporte manual verificado (`localStorage`).
- Backend OpenRouter implementado y con sintaxis validada.
- Calculadora de tokens y costos funcional.
- Catálogo de modelos unificado en `data/models.js`: chat y calculadora consumen la misma lista, con tarifas de referencia y ventanas.
- Chatbot publicado en Lovable (https://pixel-perfect-recreation-3861.lovable.app), conectado a OpenRouter desde el servidor, con una lista fija de cuatro modelos `:free` y respaldo. Probado el 18 de diciembre de 2026 (ver `ENTREGA_OPENROUTER.md`). Su código vive en Lovable, no en este repositorio.

### Pendiente / bloqueado
- Sin `.env` ni `js/config.js` en el repositorio (están ignorados por git). En la copia de GitHub Pages, Gemini funciona solo si el usuario ingresa su clave desde la UI.
- La versión de este repositorio (`server.mjs` + `index.html`) no se probó con una clave real de OpenRouter ni de DeepSeek. La prueba real de OpenRouter se hizo en la versión publicada en Lovable.
- Prueba externa con otra persona y capturas de los 4 estados: no realizadas.

### Inconsistencias conocidas
1. **`data/docs.json` y `data/docs.js` desincronizados**: `docs.json` incluye `doc-10` (semana 4 del trayecto 2) y `docs.js` no.
2. **`doc-10` tiene una URL incorrecta** (apunta al museo de la WWII, no a su contenido).
3. **`README.md` obsoleto**: describe Gemini + RAG como stack principal, duplica la Bitácora y no contiene las instrucciones de ejecución que la Bitácora le atribuye.
4. **Riesgo en `server.mjs`**:
   - El servidor estático sirve cualquier archivo bajo la raíz, incluido `/.env` si existe.
   - La validación `filePath.startsWith(root)` es débil frente a rutas hermanas con prefijo común.
   - Rutas inexistentes devuelven `index.html` con HTTP 200 en lugar de 404.
5. **Sin tests, linter, formateador ni CI.**
6. `js/config.js` se referencia en `index.html` pero no existe: genera un 404 silencioso (mitigado por el fallback de `getInjectedConfig`).

---

## 8. Documentación de referencia

| Archivo | Contenido | Fiabilidad |
|---|---|---|
| `Bitacora.md` | Proceso, prompts aceptados/descartados, decisiones de UX, comparación con MedAI | Actualizada |
| `REGISTRO_CAMBIOS.md` | Historial detallado de cambios técnicos | Parcialmente desactualizado (commits) |
| `ENTREGA_OPENROUTER.md` | Prueba de conexión del chatbot publicado, problemas encontrados y cómo repetir la prueba | Actualizada |
| `COMPARACION_MODELOS.md` | Comparación Gemini, tiempos, matriz ponderada | Actualizada (fecha 2026‑12‑01) |
| `README.md` | Descripción general y prompts | **Desactualizado** |
| `AGENTS.md` | Este documento | Referencia de contexto |

---

## 9. Antes de modificar código

1. Leer este archivo y la sección relevante de `Bitacora.md`.
2. Verificar si el cambio afecta el contrato JSON del modelo o el filtrado de modelos gratuitos.
3. No tocar `.env`, `js/config.js` ni credenciales.
4. Mantener el escapado de HTML y la validación de URLs.
5. Probar con `node --check` los archivos JS/MJS modificados.
6. Si se agrega o cambia un documento, actualizar **ambos** catálogos (`docs.json` y `docs.js`).
7. Si se agrega o cambia un modelo (o su tarifa/ventana), editarlo **solo** en `data/models.js`; `app.js` y `calculadora.js` lo leerán de ahí.
8. Actualizar este archivo si cambia la arquitectura, las reglas o el estado del proyecto.
