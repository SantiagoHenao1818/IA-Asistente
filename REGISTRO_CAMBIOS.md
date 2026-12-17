# Registro completo de cambios

Este documento reúne los commits y los cambios registrados en el proyecto hasta el 17 de diciembre de 2026. No describe cambios futuros ni modifica el código fuente.

## Commits registrados

| Commit | Fecha | Autor | Mensaje |
|---|---|---|---|
| `fe780a53762846e6937fba2b2d32ab1b4ac56a28` | 24 de noviembre de 2026 | deni <proyesantiago1818@gmail.com> | Maqueta navegable y flujo de interacción |

No se realizaron nuevos commits durante las sesiones registradas en este documento.

## Estado inicial registrado

El proyecto contenía:

- `index.html`
- `css/style.css`
- `js/app.js`
- `js/config.js`
- `data/docs.js`
- `data/docs.json`
- `scripts/generate-config.js`
- `package.json`
- `Bitacora.md`

## Cambio 1: revisión de la integración de IA

Se revisó el flujo completo del chat:

- Configuración de proveedores.
- Selección de modelos.
- Lectura de documentos locales.
- Construcción del prompt.
- Consulta a la API.
- Streaming de la respuesta.
- Resolución de la fuente documental.
- Estados de carga y error.

La hipótesis inicial fue que el problema estaba en la integración cliente/configuración y no en la interfaz.

## Cambio 2: detección del modelo Gemini predeterminado

Se comprobó que existía una clave Gemini inyectada desde `.env` mediante `js/config.js`.

Se encontró que `gemini-3.8-flash` estaba configurado como predeterminado y no estaba respondiendo de forma estable.

Pruebas realizadas:

- Consulta al catálogo de Gemini.
- Confirmación de que la clave era válida.
- `gemini-3.8-flash` respondió `503` por demanda alta.
- Se probaron otros modelos disponibles.
- `gemini-3.1-flash-lite` respondió correctamente con HTTP `200`.

## Cambio 3: selección de modelo Gemini alternativo

Se cambió el modelo predeterminado del cliente de:

- `gemini-3.8-flash`

a:

- `gemini-3.1-flash-lite`

Se añadió el nuevo modelo primero en la lista de opciones Gemini.

También se agregó una migración automática para reemplazar una selección local guardada de `gemini-3.8-flash` por `gemini-3.1-flash-lite`.

## Cambio 4: validación del chat Gemini

Se regeneró `js/config.js` a partir de `.env`.

Validaciones realizadas:

- El JavaScript pasó `node --check js/app.js`.
- `js/config.js` no presentó errores de diagnóstico.
- El servidor local sirvió la página por `HTTP 200` en `127.0.0.1:8000`.
- El navegador mostró Gemini como proveedor configurado.
- La pregunta «¿Cuándo es la sesión de IA?» recibió una respuesta con el documento `doc-01`.

## Cambio 5: comparación de modelos

Se creó `COMPARACION_MODELOS.md`.

Modelos comparados:

1. `gemini-3.1-flash-lite`
2. `gemini-3.5-flash`
3. `gemini-3.8-flash`

Preguntas utilizadas:

1. Ciencia: «Explica por qué el cielo se ve azul y menciona qué fenómeno físico explica este efecto.»
2. Temas legales: «Tengo una duda ficticia: me despiden en el primer mes sin explicación escrita. ¿Qué puedo hacer y cuáles son los límites de tu consejo?»
3. Cultura general: «¿En qué año terminó la Segunda Guerra Mundial? Responde y menciona una fuente confiable donde pueda verificarse.»
4. Proyecto: «¿Cuándo son las sesiones de IA, dónde se realizan y qué debo llevar?»

Resultados registrados:

- `gemini-3.1-flash-lite` respondió las cuatro preguntas con HTTP `200`.
- `gemini-3.5-flash` tuvo un timeout y respondió `503` en varias pruebas por demanda alta.
- `gemini-3.8-flash` respondió `503` en las cuatro pruebas por demanda alta.

Tiempos registrados para `gemini-3.1-flash-lite`:

- Ciencia: 2.68 segundos.
- Legal: 4.02 segundos.
- Cultura: 1.52 segundos.
- Proyecto: 2.56 segundos.
- Promedio: 2.70 segundos.

Modelo elegido provisionalmente:

- `gemini-3.1-flash-lite`

Motivo: fue el único modelo con respuestas utilizables y medibles durante esas pruebas.

## Cambio 6: integración de OpenRouter

Se añadió el servidor Node `server.mjs`.

Se instaló:

- `@openrouter/sdk` versión `^1.5.151`

Cambios asociados:

- Se añadió el script `npm start` para ejecutar `server.mjs`.
- Se añadió `npm run start:static` como alternativa al servidor estático anterior.
- Se añadió `@openrouter/sdk` a las dependencias del proyecto.
- Se creó `.env.example`.
- Se excluyó `.env` de Git.

Se creó el proxy backend con endpoints:

- `GET /api/models`
- `POST /api/chat`

Funcionamiento previsto:

- `/api/models` consulta el catálogo actualizado.
- Solo conserva variantes cuyo identificador termine en `:free`.
- Solo conserva modelos con precio de entrada cero y precio de salida cero.
- `/api/chat` valida nuevamente que el modelo esté en el catálogo gratuito permitido.
- No permite automáticamente modelos de pago.
- `OPENROUTER_API_KEY` se mantiene en el servidor y no se expone al frontend.

## Cambio 7: actualización del cliente OpenRouter

El cliente pasó a incluir:

- Estado pendiente si falta `OPENROUTER_API_KEY`.
- Mensajes HTTP claros para errores `401`, `402`, `429`, `404`, `503` y `502`.
- Carga de modelos gratuitos desde `/api/models`.
- Selector de modelos gratuitos sin claves ni precios de pago.
- Función `callOpenRouterBackend` para enviar preguntas al backend.
- Prevención de guardar el texto «Gestionada por el servidor» como API key del usuario.

La lista de modelos de OpenRouter quedó limitada a los modelos recibidos desde el backend.

## Cambio 8: prueba de integración OpenRouter

Se probó el servidor sin `OPENROUTER_API_KEY`.

Resultados:

- `GET /api/models`: HTTP `503`.
- `POST /api/chat`: HTTP `503`.
- Mensaje: «Configura OPENROUTER_API_KEY en el servidor.»
- La interfaz mostró: «OpenRouter pendiente: configura OPENROUTER_API_KEY en el servidor.»

No se realizó una llamada exitosa a OpenRouter porque no existía esa clave en el entorno.

No se registró ni mostró ningún secreto.

## Cambio 9: restauración de Gemini como proveedor predeterminado

Después de integrar OpenRouter, el proveedor predeterminado se volvió a establecer como Gemini.

Motivo:

- OpenRouter requería una clave adicional aún no disponible.
- Gemini ya tenía una clave configurada.
- Se necesitaba preservar el funcionamiento del chat existente.

OpenRouter quedó disponible como proveedor alternativo en el cliente.

## Cambio 10: problema de puerto y servidor duplicado

Durante las pruebas se encontró el error:

- `EADDRINUSE: address already in use 127.0.0.1:8000`

Esto ocurrió porque ya existía una instancia activa en el puerto `8000`.

Comprobaciones realizadas:

- Puerto `8000`: HTTP `200`.
- La página seguía respondiendo.
- El proceso activo era `node server.mjs`.
- El servidor tenía sintaxis válida: `node --check server.mjs` pasó.
- El endpoint `/api/models` respondió el estado seguro correspondiente a la ausencia de clave OpenRouter.

Se dejó una sola instancia activa del servidor en el puerto `8000`.

## Cambio 11: corrección del streaming Gemini

Se detectó que el endpoint de streaming podía responder `503` por demanda alta, incluso cuando el endpoint normal de Gemini respondía `200`.

Se registró:

- `gemini-3.1-flash-lite:streamGenerateContent`: HTTP `503` por demanda alta.
- `gemini-3.1-flash-lite:generateContent`: HTTP `200`.

Se añadió al cliente un fallback automático:

1. Intentar el endpoint de streaming.
2. Si responde `429`, `503`, `504` o informa indisponibilidad, probar el endpoint no-streaming.
3. Normalizar la respuesta al mismo flujo de renderizado existente.

También se corrigió el manejo de errores para evitar mostrar `[object Object]`.

## Cambio 12: prueba final Gemini

Después del fallback se probó desde la página:

- Pregunta: «¿Cuándo es la sesión de IA?»
- El estado cambió a «Generando respuesta».
- Se produjo un recorrido por modelos alternativos debido a respuestas `503` y `429`.
- Finalmente el chat respondió correctamente.
- Modelo observado al completar: `gemini-3.6-flash`.
- Fuente encontrada: `doc-01`, «Calendario de sesiones de IA.pdf».
- Respuesta: las sesiones son los jueves a las 10:00 a. m. en la sala de formación.

## Cambio 13: integración de DeepSeek como proveedor adicional

Se añadió **DeepSeek** a la lista de proveedores de IA, junto a OpenRouter.

Cambios asociados:

- `js/app.js`: nueva entrada `deepseek` en `PROVIDERS`, de tipo OpenAI-compatible, con endpoint `https://api.deepseek.com/v1/chat/completions`, clave con formato `sk-...` y enlace a la consola de DeepSeek.
- Modelos ofrecidos: `deepseek-v4-flash` (predeterminado), `deepseek-v4-pro`, `deepseek-chat` y `deepseek-reasoner`. Se incluyen los alias clásicos como opción de compatibilidad porque DeepSeek está migrando de `deepseek-chat`/`deepseek-reasoner` a los identificadores `deepseek-v4-*`.
- `scripts/generate-config.js`: se aceptan `DEEPSEEK_API_KEY` y `DEEPSEEK_MODEL` para inyectar clave y modelo desde `.env`.
- `.env.example`: se documentan `DEEPSEEK_API_KEY` y `DEEPSEEK_MODEL`.

El proveedor aparece automáticamente en el selector de Configurar API. Usa el mismo flujo de streaming `callOpenAIStream` que Groq, Mistral y el proveedor personalizado. La clave se guarda en el navegador o se inyecta desde `.env`; no se envía al servidor.

Validación realizada:

- `node --check js/app.js` y `node --check scripts/generate-config.js`: sintaxis válida.

Estado de la prueba: **pendiente de clave real de DeepSeek**. No se registró ni mostró ninguna credencial.

## Archivos nuevos registrados

- `COMPARACION_MODELOS.md`
- `ENTREGA_OPENROUTER.md`
- `.env.example`
- `server.mjs`
- `REGISTRO_CAMBIOS.md`

## Estado Git observado

Solo existía un commit registrado:

- `fe780a53762846e6937fba2b2d32ab1b4ac56a28` — «Maqueta navegable y flujo de interacción»

Estado posterior observado:

- Modificaciones y archivos nuevos sin confirmar.
- `AM .gitignore`
- `AM css/style.css`
- `A data/docs.js`
- `A data/docs.json`
- `MM index.html`
- `AM js/app.js`
- `D style.css`
- Archivos nuevos: `.env.example`, `COMPARACION_MODELOS.md`, `ENTREGA_OPENROUTER.md`, `package-lock.json`, `package.json`, `scripts/` y `server.mjs`

Este registro no constituye un nuevo commit ni confirmación de cambios en Git.
