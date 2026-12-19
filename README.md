# Bitácora Principal

## Demo pública

Chatbot publicado y conectado a OpenRouter con modelos gratuitos: [Abrir NEXUS AI](https://pixel-perfect-recreation-3861.lovable.app). No pide clave al usuario: la clave está guardada como secreto en el servidor.

La versión de este repositorio (`index.html`) también está en GitHub Pages ([abrir](https://santiagohenao1818.github.io/IA-Asistente/)), pero esa copia es estática: solo responde si cada persona ingresa su propia clave de Google Gemini desde el botón de configuración. No publiques ni compartas claves privadas.

## Introducción

Buscando crear una aplicacion con sentido solido, nos enfocamos en una necesidad, en este caso tomamos las plantillas de universidades del propio sistema **riwi**. Sabemos que se puede volver engorroso el hecho de querer buscar una reunion, el caso de una conferencia o clase, decicimos crear un **chat bot** para preguntarle la informacion pertinente.

La interfaz la creamos pensando en **tema oscuro sobrio***, tiene los respectivos parametros que todo asistente deberia tener:

* La especificacion de que se trabaja con una **inteligencia artificial** y que pude cometer errores, la informacion puede no ser veridica.
* Siguiendo los parametros del **campo vacio** con su respectiva guia o palabra clave para buscar.
* Un **boton para buscar** y el paso entre los campos de busqueda analizis.
* Metodo apra saber que al app si esta funcionando y recibio tu peticion como un **cargando**.
* Tambien cuando la respuesta con un respectivo **documentacion** que es como el respaldo de seguiridad para aquello que se llama.

## Preguntas sin respaldo local

Cuando el asistente no encuentra información en sus documentos, primero conserva el mensaje de error habitual y consulta la API pública gratuita de DuckDuckGo para futuras preguntas. Esta búsqueda no usa la clave de OpenRouter ni realiza otra llamada a un modelo de IA, pero la API de respuestas instantáneas puede no encontrar resultados para todos los temas. La pregunta se envía a DuckDuckGo.

Si encuentra una respuesta y fuentes, se guarda en el almacenamiento local del navegador. Al repetir la misma pregunta, se muestra la respuesta guardada con sus enlaces. Si no encuentra información suficiente, se puede aportar una respuesta y una URL pública verificable desde el mismo mensaje; también quedará disponible para consultas posteriores en ese navegador.

La búsqueda automática requiere ejecutar la aplicación con `npm start` para habilitar `/api/research`. Si falla o no hay resultados, se puede abrir DuckDuckGo desde el error y agregar la información verificada manualmente.

## PROMPS:
Se recopilaron una cantidad de promps que fueron fundamentales en la realizacion del trabajo, igualmente se tiene en cuenta los que fueron base y ayudaron a la realizacion del mismo. 

NEXUS AI — Asistente Inteligente con Gemini API & RAG Local

Prototipo de asistente web interactivo desarrollado con HTML5, CSS3 y JavaScript Vanilla, conectado a la API de Google Gemini y respaldado por una base de conocimiento local (docs.json). El sistema cuenta con una interfaz moderna de estética Dark Neon, control de acceso en cliente, configuración dinámica de credenciales (API Key), selector de modelos de IA y una arquitectura basada en estados de interfaz (Empty, Loading, Answer, Error).

Bitácora de Prompts y Evolución del Proyecto

Durante el desarrollo se aplicó ingeniería de prompts iterativa, validando cada capa de la aplicación (seguridad en frontend, selección de modelos, UX, diseño visual y control de alucinaciones) antes de integrarla al código final.

# NEXUS AI — Asistente Inteligente con Gemini API & RAG Local

Prototipo de asistente web interactivo desarrollado con **HTML5, CSS3 y JavaScript Vanilla**, conectado a la **API de Google Gemini** y respaldado por una base de conocimiento local (`docs.json`). El sistema cuenta con una interfaz moderna de estética **Dark Neon**, control de acceso en cliente, configuración dinámica de credenciales (`API Key`), selector de modelos de IA y una arquitectura basada en estados de interfaz (*Empty, Loading, Answer, Error*).

---

##  Bitácora de Prompts y Evolución del Proyecto

Durante el desarrollo se aplicó ingeniería de prompts iterativa, validando cada capa de la aplicación (seguridad en frontend, selección de modelos, UX, diseño visual y control de alucinaciones) antes de integrarla al código final.

---

###  1. Prompts Aceptados e Implementados

#### Fase 1: Acceso, Configuración de API Key y Selector de Modelo IA
* **Pantalla de inicio de sesión y configuración de credenciales:**
  > *"Crea una vista inicial de acceso / inicio de sesión donde el usuario pueda ingresar su nombre de perfil y su propia `API Key` de Gemini antes de entrar al chat. Guarda estos datos temporalmente en `sessionStorage` para no quemar llaves en el código fuente y agrega un botón de cerrar sesión para limpiar los datos."*
* **Selector dinámico de modelos de IA:**
  > *"Agrega un menú desplegable (`<select>`) en la barra superior de la interfaz para que el usuario pueda elegir qué modelo de IA utilizar en tiempo real (ej. `gemini-2.5-flash` para respuestas rápidas o `gemini-2.5-pro` para razonamiento profundo), actualizando dinámicamente la URL del endpoint en cada petición."*

#### Fase 2: Estructura Base, Motor de Estados y Rediseño Visual (Dark Neon UI)
* **Diseño de arquitectura de estados:**
  > *"Crea la estructura HTML y CSS para NEXUS AI. Necesito que la interfaz maneje 4 estados visuales claros y separados: estado vacío (`empty`) con sugerencias rápidas, estado cargando (`loading`) con indicador visual, estado de respuesta (`answer`) con tarjeta de fuente verificada, y estado de error (`error`) con botón de reintento."*
* **Modernización visual con estética Neón sin alterar la estructura:**
  > *"Mejora el diseño visual de `styles.css` manteniendo exactamente la misma estructura HTML y jerarquía de contenedores iniciales. Aplica una estética moderna sobre fondo oscuro profundo con acentos de colores neón (cian eléctrico, violeta/magenta brillante y verde esmeralda para estados verificados), efectos sutiles de brillo (`box-shadow` / `glow`), bordes translúcidos y transiciones suaves en botones e inputs."*
* **Gestión de vista en JavaScript:**
  > *"Escribe la lógica en JavaScript puro (`app.js`) usando una función central `setState(nuevoEstado)` para alternar dinámicamente la visibilidad de los contenedores en el DOM sin recargar la página."*

#### Fase 3: Base de Conocimiento Local (`docs.json`)
* **Estructuración del catálogo documental:**
  > *"Genera un archivo `docs.json` con estructura de arreglo de objetos para una base de conocimiento local. Cada documento debe incluir: `id`, `titulo`, `categoria`, `contenido` y `ultima_actualizacion`, pensado para ser consultado como contexto antes de llamar a la API."*

#### Fase 4: Integración con Gemini API y Control de Alucinaciones (System Prompt)
* **Prompt de sistema inyectado en las peticiones (`fetch`):**
  > *"Eres NEXUS AI, un asistente técnico preciso. Responde ÚNICAMENTE utilizando la información proporcionada en el contexto de `docs.json`. Si la respuesta no se encuentra en los documentos, indica explícitamente que no tienes información verificada. Devuelve siempre un JSON estricto con las llaves: `respuesta`, `fuente_id`, `fuente_titulo` y `confianza`."*
* **Conexión asíncrona y manejo de errores HTTP:**
  > *"Implementa la función `consultarGemini(preguntaUsuario)` en `app.js` usando `fetch` y `async/await` tomando la `API Key` y el modelo seleccionado por el usuario. Incluye bloques `try/catch` para capturar errores de autenticación (HTTP 400/403), límites de cuota (HTTP 429) o fallos de red, disparando el estado `error` con un mensaje claro."*

#### Fase 5: Resiliencia y Refactorización
* **Mecanismo de respaldo (*Fallback*) automático:**
  > *"Agrega una lógica de respaldo en la petición a la API: si el modelo elegido por el usuario falla o está saturado, reintenta automáticamente la consulta con un modelo alternativo de la familia Flash antes de mostrar el error."*
* **Código limpio y modular:**
  > *"Refactoriza el recorrido y filtrado de `docs.json` usando bucles `for...of` claros y funciones pequeñas separadas por responsabilidad (autenticación, manejo de DOM, búsqueda de contexto y llamadas a la API)."*

---

###  2. Prompts Descartados, Ignorados o Modificados

En el proceso se probaron enfoques que fueron rechazados o ajustados tras evaluar la seguridad, la experiencia de usuario, la estética y la simplicidad del proyecto:

* **Rediseño que alteraba la estructura HTML y saturaba la pantalla (Modificado):**
  > *"Reconstruye toda la interfaz desde cero con barras laterales flotantes, animaciones 3D pesadas y múltiples paneles de métricas."*
  * **Motivo del cambio:** Se descartó porque rompía la arquitectura limpia y directa de los 4 estados iniciales. Se optó por mantener el esqueleto HTML original y elevar únicamente la capa visual mediante variables CSS y acentos neón equilibrados.

* **Interfaz clara con estética corporativa genérica (Descartado):**
  > *"Diseña una interfaz blanca estilo chat tradicional con burbujas azules y avatar robótico."*
  * **Motivo del cambio:** Se reemplazó por la identidad visual *Dark Neon* con alto contraste y apariencia tecnológica moderna.

* **API Key quemada en el código fuente (Descartado por seguridad):**
  > *"Pon la API Key directamente en una constante dentro de `app.js` para probar rápido."*
  * **Motivo del cambio:** Representaba un riesgo crítico al subir el proyecto a GitHub. Se reemplazó por el formulario de inicio de sesión donde cada usuario ingresa su propia llave.

* **Backend en Node.js / Express para login y sesiones (Descartado):**
  > *"Crea un servidor backend con base de datos para registrar usuarios y guardar sus API Keys encriptadas."*
  * **Motivo del cambio:** Se ignoró para mantener el proyecto 100% *Client-Side* (ejecutable directamente en el navegador) y agilizar el despliegue.

* **Modelo de IA fijo sin opción de cambio (Modificado):**
  > *"Conecta todas las peticiones exclusivamente a un único endpoint fijo de Gemini."*
  * **Motivo del cambio:** Se modificó para añadir el selector de modelos en la interfaz, permitiendo probar distintos niveles de velocidad y capacidad según la consulta.

* **Respuestas en texto plano sin estructura (Descartado):**
  > *"Muestra la respuesta directa del modelo dentro de un `<div>` sin formateo adicional."*
  * **Motivo del cambio:** Se descartó porque dificultaba validar qué documento respaldaba la respuesta. Se reemplazó por salida estructurada en JSON con cita de fuente.

* **Uso de frameworks pesados (Ignorado):**
  > *"Dame el código de este asistente usando React, Tailwind CSS y LangChain."*
  * **Motivo del cambio:** Se rechazó para priorizar el dominio de **HTML5, CSS3 y JavaScript Vanilla** sin dependencias externas ni procesos de compilación.

---

## Integrantes:
-Santiago Henao Cuervo.
-Andres Felipe Cardona Gil
-Juan Jose Viana
-Nilson Velasco
-Danna Melisa Acevedo
