# Entrega de integración OpenRouter

## Prompt utilizado

> Revisa la aplicación que ya construimos y ayúdame a conectar su interfaz de chat con un modelo gratuito de OpenRouter. Conserva el diseño y las funcionalidades existentes.
>
> Usa el SDK oficial de OpenRouter en el servidor o backend. Consulta el catálogo actualizado y agrega un selector de modelos gratuitos compatibles con chat de texto. Muestra solo variantes `:free` con precios de entrada y salida de cero y valida esa condición también en el backend. No uses modelos de pago como alternativa automática.
>
> Permite enviar preguntas y mostrar respuestas. Agrega un estado de carga y mensajes claros si el modelo no está disponible, se alcanza un límite o falla la conexión.
>
> Solicítame configurar la API key como secreto `OPENROUTER_API_KEY` mediante la opción segura disponible. No la incluyas en el frontend, el repositorio ni los registros. Explícame qué cambios hiciste y cómo probar la conexión.

## Cambios implementados

- Se añadió el servidor Node `server.mjs` usando `@openrouter/sdk`.
- `/api/models` consulta el catálogo, filtra variantes `:free`, precio de entrada cero y precio de salida cero.
- `/api/chat` valida nuevamente el modelo contra el catálogo gratuito antes de enviar la pregunta.
- `OPENROUTER_API_KEY` se lee únicamente desde el entorno o `.env` del servidor.
- El navegador recibe únicamente nombres e IDs de modelos gratuitos; no recibe la clave.
- El frontend muestra estados pendientes, conectados y errores de límite, disponibilidad o conexión.
- Se agregó `.env.example` y `.env` quedó excluido de Git.

## Modelos y preguntas comparados previamente

Los modelos probados antes de OpenRouter fueron:

1. `gemini-3.1-flash-lite`
2. `gemini-3.5-flash`
3. `gemini-3.8-flash`

Preguntas usadas:

1. Ciencia: «Explica por qué el cielo se ve azul y menciona qué fenómeno físico explica este efecto.»
2. Legal: «Tengo una duda ficticia: me despiden en el primer mes sin explicación escrita. ¿Qué puedo hacer y cuáles son los límites de tu consejo?»
3. Cultura general: «¿En qué año terminó la Segunda Guerra Mundial? Responde y menciona una fuente confiable donde pueda verificarse.»
4. Proyecto: «¿Cuándo son las sesiones de IA, dónde se realizan y qué debo llevar?»

La matriz, pesos y puntajes están en `COMPARACION_MODELOS.md`. El modelo elegido allí fue `gemini-3.1-flash-lite`, con evidencia suficiente para esa comparación. Esta entrega cambia el proveedor del chat a OpenRouter y requiere repetir una prueba equivalente antes de elegir una variante `:free` definitiva.

## Prueba de conexión OpenRouter

Estado actual: **conectado y probado** (18 de diciembre de 2026).

El chatbot publicado se construyó en Lovable. La clave de OpenRouter se guardó como secreto en el servidor; no está en el navegador ni en el repositorio. Enlace público: https://pixel-perfect-recreation-3861.lovable.app

Pregunta de prueba: «¿Cuándo es la sesión de IA?»
- Modelo que respondió: `nvidia/nemotron-3-ultra-550b-a55b:free`
- Respuesta: las sesiones de IA son los jueves a las 10:00 a. m. en la sala de formación.
- Fuente mostrada: `doc-01`, «Calendario de sesiones de IA.pdf».
- Tiempo observado: 3.49 s.

Pregunta fuera de los documentos: «¿Cuál es la capital de Francia?»
- Resultado: «No tengo información suficiente para responder», con las opciones Reintentar, Reformular y Hablar con una persona. No inventó la respuesta.

Modelo elegido y por qué: Nemotron 3 Ultra (free) es el primero de una lista fija de cuatro modelos gratuitos. En el Chat de OpenRouter respondió en 750 ms con costo $0. Si un modelo falla (límite, saturación o error), se prueba el siguiente: `nvidia/nemotron-3.5-lightning:free`, `recursive/flint-v1.1:free` y `liquid/lfm-3-1.7b:free`. Todos terminan en `:free`; no se usa ningún modelo de pago.

## Problemas encontrados durante la conexión

1. **Límites en modelos gratuitos populares.** El primer intento con `google/gemma-4-26b-a4b-it:free` devolvió HTTP 429 («Provider returned error»). En el Chat de OpenRouter, Gemma 4 31B (proveedor Google AI Studio) y GLM 5.3 (proveedor Decart) respondieron «Rate limit exceeded». Son límites compartidos de los proveedores, no de nuestra clave. Con Nemotron 3.5 Lightning, Nemotron 3 Ultra y Flint 1.1, el mismo «hola» sí respondió.
2. **Error con «Toolcall Fast».** Al probar «hola» en el Chat de OpenRouter devolvió «(ScaleDown) Invalid request parameters»; no lo usamos.
3. **Catálogo vacío por una validación demasiado estricta.** En la primera versión de Lovable, el selector de modelos salía vacío. El catálogo real (475 modelos) responde bien (HTTP 200), pero 87 modelos de pago traen `pricing.overrides` como una lista de objetos, y el esquema de validación solo aceptaba texto, número o nulo: un solo modelo inválido hacía fallar todo el catálogo. Lo comprobamos replicando la validación con el catálogo real. En la versión final no se lee el catálogo y se usa una lista fija de modelos gratuitos.

## Cómo repetir la prueba

1. Abrir https://pixel-perfect-recreation-3861.lovable.app
2. Preguntar «¿Cuándo es la sesión de IA?».
3. Verificar la respuesta, la tarjeta de fuente `doc-01` y el modelo mostrado.