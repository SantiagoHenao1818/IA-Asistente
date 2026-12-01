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

Estado actual: **pendiente**.

Intento realizado:

- Pregunta ficticia: «¿Cuándo es la sesión de IA?»
- Modelo: no se seleccionó ni envió ninguno porque no hay clave y el catálogo no puede consultarse.
- Resultado: HTTP `503` en `/api/models` y `/api/chat`.
- Mensaje seguro: «Configura OPENROUTER_API_KEY en el servidor.»
- El navegador mostró: «OpenRouter pendiente: configura OPENROUTER_API_KEY en el servidor.»

No se compartió ni confirmó ninguna API key. Esta es la única causa conocida del bloqueo actual.

## Cómo completar la prueba

1. Copiar `.env.example` a `.env` si no existe.
2. Configurar `OPENROUTER_API_KEY` como secreto en el servidor.
3. Reiniciar con `npm start`.
4. Abrir `http://127.0.0.1:8000/`.
5. Abrir Configurar API y seleccionar un modelo cuyo identificador termine en `:free`.
6. Enviar: «¿Cuándo es la sesión de IA?»
7. Registrar el modelo exacto devuelto por el backend, el tiempo observado y la respuesta.

## Carga, límites y errores

El formulario mantiene el estado ocupado durante la solicitud. El backend devuelve mensajes legibles para:

- clave ausente o inválida;
- límite de solicitudes;
- modelo no disponible;
- crédito/cuota agotada;
- fallo de conexión.
