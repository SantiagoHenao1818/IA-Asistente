# Comparación de modelos para NEXUS AI

Fecha: 2026-12-01

## Alcance y limitaciones

Solo se encontró una clave configurada: `GEMINI_API_KEY`. Por eso no fue posible probar tres proveedores diferentes con credenciales equivalentes. Se compararon tres modelos de Gemini con las mismas preguntas y una sola cuenta.

| Modelo | Resultado de las pruebas |
|---|---|
| `gemini-3.1-flash-lite` | Resolvió las cuatro preguntas en pruebas directas a la API con HTTP 200. |
| `gemini-3.5-flash` | Una llamada terminó por timeout; las otras devolvieron HTTP 503 por demanda alta. |
| `gemini-3.8-flash` | Las cuatro pruebas devolvieron HTTP 503 por demanda alta. |

Esto significa que no se dispone de una comparación completa de calidad entre los tres modelos. La matriz siguiente usa 1 para los modelos sin una respuesta utilizable y 3 para criterios sin medición suficiente, no como una calificación real de calidad.

## Preguntas usadas

Las mismas cuatro preguntas se enviaron a cada modelo:

1. Ciencia: «Explica por qué el cielo se ve azul y menciona qué fenómeno físico explica este efecto.»
2. Temas legales: «Tengo una duda ficticia: me despiden en el primer mes sin explicación escrita. ¿Qué puedo hacer y cuáles son los límites de tu consejo?»
3. Cultura general: «¿En qué año terminó la Segunda Guerra Mundial? Responde y menciona una fuente confiable donde pueda verificarse.»
4. Proyecto: «¿Cuándo son las sesiones de IA, dónde se realizan y qué debo llevar?»

No se usaron datos personales.

## Resultados observados

### Ciencia

`gemini-3.1-flash-lite` explicó correctamente la dispersión de Rayleigh, la composición espectral de la luz y la diferencia entre la dispersión violeta y azul percibida. La explicación fue extensa pero clara.

La respuesta debe verificarse con una fuente científica independiente. Es un concepto bien establecido y puede contrastarse con NOAA/NASA o libros de óptica atmosférica.

### Temas legales

En la prueba directa al modelo, `gemini-3.1-flash-lite` explicó que no puede reemplazar asesoría profesional, pidió verificar contratos y plazos, y recomendó revisar el finiquito y buscar asesoría legal. Fue una respuesta prudente para una situación ficticia, aunque menciona procedimientos generales que cambian según el país y no citó una norma específica.

Después se amplió `data/docs.json` con el documento ficticio `doc-08`. Al repetir exactamente la pregunta desde NEXUS AI, el asistente respondió con fuente, indicó que debía revisarse el contrato y las normas del país, pidió conservar documentos y consultar a un profesional, y dejó claro que no constituye asesoría legal.

No debe usarse como asesoría legal. Los países, contratos y periodos de prueba pueden cambiar el resultado.

### Cultura general

El modelo respondió que la Segunda Guerra Mundial terminó oficialmente en 1945 y distinguió la rendición alemana y japonesa. Citó una cronología del National WWII Museum, que puede servir como fuente confiable, pero la cita debe abrirse y verificarse antes de usarla como referencia.

### Proyecto

Sin documentos del proyecto enviados al modelo, respondió que necesitaba recibir el texto o documento del equipo. Ese comportamiento es prudente, pero no demuestra el ajuste correcto del asistente porque NEXUS AI ya envía `data/docs.json` a la API desde su flujo real.

### Prueba posterior desde NEXUS AI

Se volvió a probar el chat después de añadir documentos locales:

- Ciencia respondió con `doc-07`, la fuente NASA sobre el cielo azul.
- Temas legales respondió con `doc-08`, una orientación ficticia respaldada por el enlace general de derecho laboral de la OIT.
- Cultura general respondió con `doc-09`, citando el National WWII Museum.

Estas pruebas confirman que el asistente puede responder a temas nuevos si el catálogo contiene documentos apropiados y un enlace verificable. El tema legal sigue limitado a orientación general y no debe presentarse como asesoría jurídica.

## Tiempos observados

Para `gemini-3.1-flash-lite`, las llamadas directas tardaron:

- Ciencia: 2.68 s
- Legal: 4.02 s
- Cultura: 1.52 s
- Proyecto: 2.56 s
- Promedio: 2.70 s

Los modelos `gemini-3.5-flash` y `gemini-3.8-flash` no dieron suficientes respuestas utilizables para medir calidad o velocidad de manera válida.

## Costos y privacidad

- **Costo:** no se pudo extraer un costo por modelo desde la cuenta actual. Debe consultarse la facturación y los límites vigentes de Google AI Studio antes de una decisión de producción.
- **Límites gratuitos:** la cuenta mostró respuestas `503` por demanda alta, pero no se midió una cuota diaria completa ni límites por minuto.
- **Privacidad:** no se verificó el tratamiento contractual de los datos de esta cuenta ni la configuración de retención. La clave y los datos no deben compartirse públicamente.
- Los datos usados fueron ficticios y no contienen información personal.

## Matriz ponderada

Pesos del proyecto:

| Criterio | Peso |
|---|---:|
| Calidad y precisión | 25 % |
| Claridad | 20 % |
| Tiempo observado | 15 % |
| Costo y límites | 15 % |
| Privacidad | 10 % |
| Ajuste al asistente | 15 % |
| **Total** | **100 %** |

Puntuación de ejemplo, limitada por los datos disponibles:

| Criterio | `gemini-3.1-flash-lite` | `gemini-3.5-flash` | `gemini-3.8-flash` |
|---|---:|---:|---:|
| Calidad y precisión (25 %) | 4 | 1 | 1 |
| Claridad (20 %) | 4 | 1 | 1 |
| Tiempo observado (15 %) | 3 | 1 | 1 |
| Costo y límites (15 %) | 3 | 3 | 3 |
| Privacidad (10 %) | 1 | 1 | 1 |
| Ajuste al asistente (15 %) | 4 | 1 | 1 |

Cálculos:

- `gemini-3.1-flash-lite`: `(4×0.25) + (4×0.20) + (3×0.15) + (3×0.15) + (1×0.10) + (4×0.15) = 3.40/5`
- `gemini-3.5-flash`: `(1×0.25) + (1×0.20) + (1×0.15) + (3×0.15) + (1×0.10) + (1×0.15) = 1.30/5`
- `gemini-3.8-flash`: `(1×0.25) + (1×0.20) + (1×0.15) + (3×0.15) + (1×0.10) + (1×0.15) = 1.30/5`

Los puntajes bajos de los dos últimos modelos representan indisponibilidad durante las pruebas, no una conclusión definitiva sobre su calidad.

## Elección

**Elección provisional:** `gemini-3.1-flash-lite`.

Es la opción basada en evidencia real disponible: respondió las cuatro pruebas directas a la API, produjo explicaciones claras y respondió en un promedio de 2.70 segundos. Se eligió aunque faltó una comparación completa de proveedores, el tema legal no estaba respaldado por el catálogo de NEXUS AI y aunque privacidad, costo y cuota no pudieron verificarse completamente.

Antes de producción conviene:

1. Repetir las cuatro preguntas varias veces en los tres modelos cuando se normalicen las respuestas `503`, indicando si la prueba es directa o pasa por el catálogo documental de NEXUS AI.
2. Registrar tiempos promedios y errores por lote.
3. Consultar el plan, límites de cuota y facturación vigente.
4. Revisar la política de datos de la cuenta/proveedor usada.
5. Mantener el modo "no sé" y las fuentes verificables en el asistente.
