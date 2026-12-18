# Bitácora del proyecto — NEXUS AI

Este documento registra el proceso: por qué hicimos el asistente, los prompts usados, lo que descartamos y lo que cambiamos después de probarlo con otro equipo. Para ejecutar y publicar el proyecto, ver `README.md`.

## 1. Introducción y necesidad

Tomamos como punto de partida las plantillas de universidades del sistema **Riwi**. Buscar una reunión, una conferencia o una clase entre muchos documentos se vuelve engorroso, así que creamos un **chatbot** al que se le pregunta la información y responde con su respaldo.

## 2. Identidad visual

La interfaz usa un **tema oscuro sobrio**: fondo azul muy oscuro, acento violeta para las acciones, verde para lo verificado (la fuente) y ámbar para avisos. Se descartó un diseño claro de chat genérico y también uno cargado de animaciones y paneles. En la primera versión se pidió una estética «neón»; la versión final quedó en un tema oscuro con acentos suaves, que cansa menos la lectura y deja el protagonismo a la fuente.

## 3. Elementos de un asistente responsable que incluimos

* **Aviso de que es una IA** y de que puede cometer errores, visible arriba, junto al título.
* **Estado vacío** con una pregunta de ejemplo para empezar.
* **Estado cargando** («Pensando…») para saber que la petición llegó.
* **Respuesta con su documento de respaldo** (la fuente).
* **Error honesto** («No tengo información suficiente») con salidas: reintentar, reformular y hablar con una persona.

## 4. Preguntas sin respaldo local

Cuando el asistente no encuentra información en sus documentos, primero conserva el mensaje de error habitual y consulta la API pública gratuita de DuckDuckGo para futuras preguntas. Esta búsqueda no usa la clave de OpenRouter ni realiza otra llamada a un modelo de IA, pero la API de respuestas instantáneas puede no encontrar resultados para todos los temas. La pregunta se envía a DuckDuckGo.

Si encuentra una respuesta y fuentes, se guarda en el almacenamiento local del navegador. Al repetir la misma pregunta, se muestra la respuesta guardada con sus enlaces. Si no encuentra información suficiente, se puede aportar una respuesta y una URL pública verificable desde el mismo mensaje; también quedará disponible para consultas posteriores en ese navegador.

La búsqueda automática requiere ejecutar la aplicación con `npm start` para habilitar `/api/research`. Si falla o no hay resultados, se puede abrir DuckDuckGo desde el error y agregar la información verificada manualmente.

## 5. Prompts

Se recopilaron los prompts fundamentales y los que sirvieron de base. Primero el prompt de partida de la maqueta y después la bitácora de la versión conectada a modelos.

### 5.1 Prompt inicial de la maqueta (HTML y CSS)

> Actúa como un diseñador UX/UI y desarrollador frontend experto en interfaces para aplicaciones con inteligencia artificial (IA).
> Necesito que me ayudes a construir una **maqueta navegable con HTML y CSS** (sin conectar ningún modelo de IA real todavía, ya que primero vamos a validar la experiencia y luego integramos) para un **Asistente con IA** que cumpla con el recorrido completo de interacción y buenas prácticas de UX para LLMs.
>
> **Contexto y principio de diseño:** Un LLM puede alucinar, cambiar de respuesta o no saber algo. La interfaz no debe ocultarlo: debe ayudar a entender, verificar y corregir. Diseñar una app con IA también es diseñar sus errores y sus límites con transparencia.
>
> **Requisitos obligatorios de la interfaz y el flujo**
> 1. **Aviso de límites visible en la vista:** un aviso claro e integrado en la interfaz que indique que es una IA y que puede fallar o cometer errores (por ejemplo, invitando a verificar información importante).
> 2. **Recorrido completo de una pregunta (estados navegables):**
>    - **Estado Vacío / Consulta:** un campo de consulta claro, con un ejemplo de pregunta listo para probar o inspirar (ej.: «¿Cuándo es la sesión de IA?»), y estado inicial vacío bien explicado.
>    - **Estado Cargando / Espera:** un indicador visual claro de «Pensando…» para que el usuario sepa que el sistema está procesando y no crea que se colgó.
>    - **Estado Respuesta:** una respuesta corta, legible y con estructura consistente, acompañada de su **Fuente** (el documento que la respalda, con su enlace).
>    - **Estado Error / «No sé»:** un mensaje honesto y claro (evitando errores técnicos crípticos como un "Error 500" sin contexto) y **opciones de salida**: reintentar o reformular la pregunta, y escalar o **hablar con una persona** (canal o acción visible de contacto humano).
>
> **Buenas prácticas, casos reales y comparación**
> - Aplica buenas prácticas de UX en IA: jerarquía visual clara, estados diferenciados y navegables, mensajes honestos, accesibilidad y retroalimentación constante.
> - Incluye o ten en cuenta referencias de **casos reales de automatización de empresas con IA** (cómo manejan fuentes, fallos o traspaso a una persona) para fundamentar las decisiones de diseño.
> - Al final, entrégame también: (1) un **review breve con evidencia** de lo construido (qué resuelve cada estado y cómo se valida la experiencia) y (2) una **comparación breve con alguien** (por ejemplo, este enfoque transparente frente a un chatbot tradicional opaco, o comparando criterios con un compañero de equipo).
>
> **Entregable esperado**
> - Código limpio y modular en **HTML y CSS** (con un JS ligero opcional solo para navegar entre los estados *Vacío*, *Cargando*, *Respuesta* y *Error/No sé*).
> - Explicación breve de cada estado, el *review* con evidencia y la comparación solicitada.

### 5.2 Evolución de la versión conectada

> Esta parte se escribió cuando el proyecto llamaba a la API de Gemini desde el navegador. Después se añadió un servidor (`server.mjs`) para conectar OpenRouter con la clave guardada en el servidor; por eso el prompt que descartaba un backend quedó superado. Ver `ENTREGA_OPENROUTER.md`.

Durante el desarrollo se aplicó ingeniería de prompts iterativa, validando cada capa de la aplicación (seguridad en frontend, selección de modelos, UX, diseño visual y control de alucinaciones) antes de integrarla al código final.

####  Prompts aceptados e implementados

**Fase 1: Acceso, configuración de API Key y selector de modelo**
* **Pantalla de inicio de sesión y configuración de credenciales:**
  > *"Crea una vista inicial de acceso / inicio de sesión donde el usuario pueda ingresar su nombre de perfil y su propia `API Key` de Gemini antes de entrar al chat. Guarda estos datos temporalmente en `sessionStorage` para no quemar llaves en el código fuente y agrega un botón de cerrar sesión para limpiar los datos."*
* **Selector dinámico de modelos de IA:**
  > *"Agrega un menú desplegable (`<select>`) en la barra superior de la interfaz para que el usuario pueda elegir qué modelo de IA utilizar en tiempo real (ej. `gemini-2.5-flash` para respuestas rápidas o `gemini-2.5-pro` para razonamiento profundo), actualizando dinámicamente la URL del endpoint en cada petición."*

**Fase 2: Estructura base, motor de estados y rediseño visual** (tema oscuro; en el prompt original se pidió «Dark Neon»)
* **Diseño de arquitectura de estados:**
  > *"Crea la estructura HTML y CSS para NEXUS AI. Necesito que la interfaz maneje 4 estados visuales claros y separados: estado vacío (`empty`) con sugerencias rápidas, estado cargando (`loading`) con indicador visual, estado de respuesta (`answer`) con tarjeta de fuente verificada, y estado de error (`error`) con botón de reintento."*
* **Modernización visual con estética neón sin alterar la estructura:**
  > *"Mejora el diseño visual de `styles.css` manteniendo exactamente la misma estructura HTML y jerarquía de contenedores iniciales. Aplica una estética moderna sobre fondo oscuro profundo con acentos de colores neón (cian eléctrico, violeta/magenta brillante y verde esmeralda para estados verificados), efectos sutiles de brillo (`box-shadow` / `glow`), bordes translúcidos y transiciones suaves en botones e inputs."*
* **Gestión de vista en JavaScript:**
  > *"Escribe la lógica en JavaScript puro (`app.js`) usando una función central `setState(nuevoEstado)` para alternar dinámicamente la visibilidad de los contenedores en el DOM sin recargar la página."*

**Fase 3: Base de conocimiento local (`docs.json`)**
* **Estructuración del catálogo documental:**
  > *"Genera un archivo `docs.json` con estructura de arreglo de objetos para una base de conocimiento local. Cada documento debe incluir: `id`, `titulo`, `categoria`, `contenido` y `ultima_actualizacion`, pensado para ser consultado como contexto antes de llamar a la API."*

**Fase 4: Integración con Gemini API y control de alucinaciones**
* **Prompt de sistema inyectado en las peticiones (`fetch`):**
  > *"Eres NEXUS AI, un asistente técnico preciso. Responde ÚNICAMENTE utilizando la información proporcionada en el contexto de `docs.json`. Si la respuesta no se encuentra en los documentos, indica explícitamente que no tienes información verificada. Devuelve siempre un JSON estricto con las llaves: `respuesta`, `fuente_id`, `fuente_titulo` y `confianza`."*
* **Conexión asíncrona y manejo de errores HTTP:**
  > *"Implementa la función `consultarGemini(preguntaUsuario)` en `app.js` usando `fetch` y `async/await` tomando la `API Key` y el modelo seleccionado por el usuario. Incluye bloques `try/catch` para capturar errores de autenticación (HTTP 400/403), límites de cuota (HTTP 429) o fallos de red, disparando el estado `error` con un mensaje claro."*

**Fase 5: Resiliencia y refactorización**
* **Mecanismo de respaldo (*fallback*) automático:**
  > *"Agrega una lógica de respaldo en la petición a la API: si el modelo elegido por el usuario falla o está saturado, reintenta automáticamente la consulta con un modelo alternativo de la familia Flash antes de mostrar el error."*
* **Código limpio y modular:**
  > *"Refactoriza el recorrido y filtrado de `docs.json` usando bucles `for...of` claros y funciones pequeñas separadas por responsabilidad (autenticación, manejo de DOM, búsqueda de contexto y llamadas a la API)."*

####  Prompts descartados, ignorados o modificados

En el proceso se probaron enfoques que fueron rechazados o ajustados tras evaluar la seguridad, la experiencia de usuario, la estética y la simplicidad del proyecto:

* **Rediseño que alteraba la estructura HTML y saturaba la pantalla (Modificado):**
  > *"Reconstruye toda la interfaz desde cero con barras laterales flotantes, animaciones 3D pesadas y múltiples paneles de métricas."*
  * **Motivo del cambio:** Se descartó porque rompía la arquitectura limpia y directa de los 4 estados iniciales. Se mantuvo el esqueleto HTML original y se elevó solo la capa visual con variables CSS y acentos equilibrados.

* **Interfaz clara con estética corporativa genérica (Descartado):**
  > *"Diseña una interfaz blanca estilo chat tradicional con burbujas azules y avatar robótico."*
  * **Motivo del cambio:** Se reemplazó por una identidad oscura de alto contraste. En la versión final se suavizó el neón (ver sección 2).

* **API Key quemada en el código fuente (Descartado por seguridad):**
  > *"Pon la API Key directamente en una constante dentro de `app.js` para probar rápido."*
  * **Motivo del cambio:** Representaba un riesgo crítico al subir el proyecto a GitHub. Se reemplazó por el formulario donde cada usuario ingresa su propia llave y, más adelante, por una clave guardada en el servidor.

* **Backend en Node.js / Express para login y sesiones (Descartado en la primera versión):**
  > *"Crea un servidor backend con base de datos para registrar usuarios y guardar sus API Keys encriptadas."*
  * **Motivo del cambio:** Se ignoró para mantener el proyecto ejecutable directamente en el navegador. Después se añadió un servidor pequeño solo para proteger la clave de OpenRouter, sin cuentas ni base de datos de usuarios.

* **Modelo de IA fijo sin opción de cambio (Modificado):**
  > *"Conecta todas las peticiones exclusivamente a un único endpoint fijo de Gemini."*
  * **Motivo del cambio:** Se añadió el selector de modelos para probar distintos niveles de velocidad y capacidad según la consulta.

* **Respuestas en texto plano sin estructura (Descartado):**
  > *"Muestra la respuesta directa del modelo dentro de un `<div>` sin formateo adicional."*
  * **Motivo del cambio:** Dificultaba validar qué documento respaldaba la respuesta. Se reemplazó por salida estructurada en JSON con cita de fuente.

* **Uso de frameworks pesados (Ignorado):**
  > *"Dame el código de este asistente usando React, Tailwind CSS y LangChain."*
  * **Motivo del cambio:** Se rechazó para priorizar HTML5, CSS3 y JavaScript sin dependencias externas ni procesos de compilación.

## 6. Prueba con otro equipo y correcciones

**Cómo se hizo:** La prueba externa aún no se realizó. Cuando se haga, otra persona del equipo deberá abrir la aplicación durante aproximadamente 20 minutos y completar estas tareas: (1) escribir «¿Cuándo es la sesión de IA?» y revisar la fuente `doc-01`; (2) enviar una pregunta que no tenga respaldo en `data/docs.json`; (3) observar los estados vacío, cargando, respuesta y error; (4) verificar que entiende el aviso de límites y las opciones de reintentar, reformular y hablar con una persona; y (5) guardar capturas de cada resultado.

**Revisión comparativa :** Consultamos el proyecto [MedAI](https://github.com/david6661ch/MedAI) y su [demo pública](https://david6661ch.github.io/MedAI/). MedAI muestra un aviso visible de que es IA, advierte que no reemplaza a un profesional, ofrece orientación basada en reglas y fuentes, y describe límites de privacidad y consentimiento. Su README aclara que el chat actual no usa un modelo externo para tomar decisiones y que se abstiene cuando no tiene evidencia. Tomamos como referencia la visibilidad de los límites, las fuentes y la abstención; NEXUS AI conserva su propio alcance educativo y su arquitectura con modelos, por lo que no se afirma que tenga las mismas garantías ni que MedAI haya probado nuestra interfaz.

**Hallazgos del desarrollo y cambios ya registrados (no atribuidos a una prueba externa):**

| # | Hallazgo del desarrollo | Cambio registrado | Dónde se ve el cambio |
|---|---|---|---|
| 1 | OpenRouter no tenía una clave disponible y el bloqueo podía interpretarse como un fallo indefinido. | Se añadió un mensaje que indica configurar `OPENROUTER_API_KEY` y errores comprensibles para clave inválida, límites, cuota y conexión. | `server.mjs`, estado de proveedor en `js/app.js` y aviso «OpenRouter pendiente». |
| 2 | Algunas llamadas a Gemini respondieron `503` o `429`. | Se registró un fallback a una llamada no streaming y un manejo más claro de los errores. | `js/app.js` y `REGISTRO_CAMBIOS.md`. |
| 3 | Una respuesta en texto plano era difícil de verificar. | Se muestra una tarjeta con identificador y título del documento utilizado como fuente. | `data/docs.json`, `js/app.js` e `index.html`. |

**Lo que decidimos no cambiar y por qué:** Conservar las respuestas de la base documental local antes de ampliar el alcance permite comprobar información sobre fechas, documentos e instrucciones institucionales. También se decidió mantener el diseño oscuro y una sola conversación principal, porque facilita la lectura y evita distracciones con paneles adicionales. No se añadió una cuenta o una base de datos de usuarios porque no era necesario para cumplir el recorrido solicitado y habría aumentado el riesgo de almacenar datos personales.

## 7. Revisión con evidencia

| Estado | Qué resuelve | Evidencia |
|---|---|---|
| Vacío | Evita la pantalla en blanco y ofrece una consulta de inicio. | Implementado en `index.html` y `js/app.js` con el ejemplo «¿Cuándo es la sesión de IA?». Falta guardar una captura propia de NEXUS AI. |
| Cargando | Informa que la solicitud fue recibida y que el sistema está trabajando. | Implementado como estado visual «Pensando…» / «Generando respuesta» en `js/app.js`. Falta guardar una captura propia durante una consulta. |
| Respuesta | Permite verificar la respuesta con su documento de respaldo. | Probado con «¿Cuándo es la sesión de IA?» → `doc-01`, «Calendario de sesiones de IA.pdf». La respuesta observada fue: jueves a las 10:00 a. m. en la sala de formación; queda registrado en `REGISTRO_CAMBIOS.md`. |
| Error | No presenta una pregunta sin respaldo como un dato verdadero y ofrece opciones de salida. | Implementado en `js/app.js` e `index.html` con «No tengo información suficiente», reintentar, reformular y hablar con una persona. Falta guardar una captura propia con una pregunta fuera del catálogo. |

**Referencia visual externa:** La [demo de MedAI](https://david6661ch.github.io/MedAI/) muestra en su portada un aviso explícito de que es IA y puede cometer errores, junto con la recomendación de verificar la información y acudir a profesionales ante decisiones de salud. Es evidencia del referente consultado, no una captura ni una prueba de NEXUS AI.

## 8. Comparación con el referente MedAI

La comparación con MedAI es de decisiones de diseño; son proyectos con propósitos y arquitecturas diferentes.

| Criterio | MedAI (referente consultado) | NEXUS AI |
|---|---|---|
| Propósito | Orientación general de salud; declara que no diagnostica ni reemplaza atención profesional. | Consultas sobre documentos e información educativa del proyecto. |
| Fuente y límites | El README indica que usa extractos locales revisados y enlaces a las fuentes usadas; si falta evidencia, se abstiene. | Muestra la fuente documental asociada a la respuesta y contempla el mensaje «No tengo información suficiente». |
| Uso de modelos | El README indica que el chat actual no consulta un modelo externo para tomar decisiones. | Puede enviar contexto documental a un modelo configurado; no debe confundirse con el enfoque basado en reglas de MedAI. |
| Aviso | Visible en la portada: «Soy una IA, puedo cometer errores», con límites propios del contexto de salud. | Aviso visible junto al título: la IA puede cometer errores. |
| Salida | Orienta a buscar ayuda profesional, especialmente ante emergencias de salud. | Ofrece reintentar, reformular y hablar con una persona. |

## 9. Entrega final del trayecto

1. **Maquetado en HTML:** la interfaz base está en `index.html`, con los estilos responsivos en `css/style.css` y la navegación entre estados en `js/app.js`. Incluye el estado vacío, cargando, respuesta y error.
2. **Resumen de funciones y decisiones:** NEXUS AI permite consultar una base local de documentos, identificar al usuario que trabaja con la interfaz, seleccionar agentes y modelos disponibles, mostrar una fuente verificable y conservar respuestas que se puedan comprobar. Varias preguntas se soportan desde el catálogo `data/docs.json`; el aviso visible indica que se utiliza IA y que puede cometer errores. Las respuestas fuera del catálogo deben indicar que no existe información suficiente, y el sistema ofrece reintento, reformulación y escalamiento a una persona.
3. **Conexión con OpenRouter:** existe integración mediante `server.mjs` y `/api/chat`. El backend filtra modelos gratuitos compatibles que terminan en `:free` y valida la clave del servidor. Esta entrega quedó pendiente de una prueba pública completa porque no se encontró una `OPENROUTER_API_KEY` configurada ni confirmada en el repositorio.
4. **Chatbot publicado:** NEXUS AI sigue pendiente de publicación y de una prueba externa. La [demo de MedAI](https://david6661ch.github.io/MedAI/) se incluye únicamente como referente consultado, no como enlace de publicación de NEXUS AI. Para la entrega, debe agregarse el enlace público propio después de desplegarlo y probarlo.

## Integrantes

- Santiago Henao Cuervo
- Andrés Felipe Cardona Gil
- Juan José Viana
- Nilson Velasco
- Danna Melisa Acevedo