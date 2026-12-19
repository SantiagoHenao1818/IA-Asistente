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

**Fase 6: Chatbot publicado en Lovable conectado a OpenRouter**
* **Prompt para construir el chatbot con modelos gratuitos (resumido):**
  > *"Crea un asistente de chat llamado NEXUS AI, con tema oscuro sobrio... Usa OpenRouter solo desde una función del servidor, nunca desde el navegador. NO consultes el catálogo de modelos de OpenRouter. Usa esta lista fija de modelos gratuitos, en este orden, y si uno falla (límite 429, saturado o error) prueba el siguiente: nvidia/nemotron-3-ultra-550b-a55b:free, nvidia/nemotron-3.5-lightning:free, recursive/flint-v1.1:free, liquid/lfm-3-1.7b:free..."*
  * Resultado: el chatbot responde «¿Cuándo es la sesión de IA?» con `doc-01` y muestra el modelo que respondió.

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

* **Selector de modelos leído desde el catálogo de OpenRouter (Descartado):**
  > *"Agrega un selector con los modelos gratuitos (:free) disponibles y, si el modelo elegido está limitado o saturado, reintenta automáticamente con otro modelo :free distinto. Nunca uses un modelo de pago."*
  * **Motivo del cambio:** la lista de modelos salía vacía. El catálogo real responde bien (HTTP 200, 475 modelos), pero 87 modelos de pago traen `pricing.overrides` como una lista y el código rechazaba el catálogo entero. Se reemplazó por una lista fija de cuatro modelos gratuitos; tres de ellos ya habían respondido en el Chat de OpenRouter.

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
2. **Resumen de funciones y decisiones:** NEXUS AI responde preguntas con una base de 10 documentos (`data/docs.json`) y siempre muestra de cuál salió la respuesta. Tiene cuatro estados (vacío, cargando, respuesta y error), una tarjeta de fuente con el id y el título del documento, el nombre del modelo que respondió y, cuando no sabe, opciones para reintentar, reformular o hablar con una persona. Estas son las tres decisiones de uso responsable que tomamos:
   * **Uso por varios usuarios:** la clave de OpenRouter la guardamos como secreto en el servidor, no en el navegador ni en el repositorio, para que cualquiera use el chat sin ver ni gastar claves ajenas. La conversación de cada persona se guarda solo en su navegador y se borra con el botón «Borrar conversación», así que unos usuarios no ven lo que preguntan otros. Usamos solo modelos gratuitos (`:free`) y una lista de respaldo: si el primero llega a su límite, se prueba el siguiente. Esa parte del respaldo se comprobó con pruebas automáticas, no con una caída real.
   * **Aviso de que se usa IA:** arriba, junto al título, siempre se ve: «Soy una inteligencia artificial y puedo cometer errores. Verifica los datos importantes en la fuente». Además, cada respuesta dice qué modelo la generó.
   * **Datos inventados:** el asistente solo responde con los documentos cargados. Si la respuesta no está, dice «No tengo información suficiente para responder» y explica que prefiere no inventarla (lo probamos con «¿Cuál es la capital de Francia?»). Cada respuesta correcta muestra su fuente para poder verificarla.
3. **Conexión con OpenRouter:** el chatbot publicado se conecta a OpenRouter desde el servidor. El modelo que respondió en las pruebas fue `nvidia/nemotron-3-ultra-550b-a55b:free`, con tres modelos gratuitos de respaldo (`nvidia/nemotron-3.5-lightning:free`, `recursive/flint-v1.1:free` y `liquid/lfm-3-1.7b:free`). Prueba del 18 de diciembre de 2026: «¿Cuándo es la sesión de IA?» respondió con `doc-01` en 3.49 segundos. Los problemas que encontramos (límites 429 en Gemma y GLM, y un catálogo de modelos que salía vacío) y cómo los resolvimos están en `ENTREGA_OPENROUTER.md`. El archivo `server.mjs` de este repositorio fue una versión anterior de la conexión y no se pudo probar por falta de clave. La versión de Lovable conserva las funciones y los estados de la maqueta en HTML, con un diseño más simplificado.
4. **Chatbot publicado:** https://pixel-perfect-recreation-3861.lovable.app. Abre sin iniciar sesión y responde. Lo probamos desde una ventana de incógnito el 18 de diciembre de 2026: «¿Cuándo es la sesión de IA?» respondió con `doc-01`, y una pregunta fuera de los documentos («¿Cuál es la capital de Francia?») respondió que no tiene información suficiente. Todavía falta la prueba con otra persona que describimos en la sección 6.

## Integrantes

- Santiago Henao Cuervo
- Andrés Felipe Cardona Gil
- Juan José Viana
- Nilson Velasco
- Danna Melisa Acevedo