# Bitácora Principal

## Introducción

Buscando crear una aplicacion con sentido solido, nos enfocamos en una necesidad, en este caso tomamos las plantillas de universidades del propio sistema **riwi**. Sabemos que se puede volver engorroso el hecho de querer buscar una reunion, el caso de una conferencia o clase, decicimos crear un **chat bot** para preguntarle la informacion pertinente.

La interfaz la creamos pensando en **colores calidos no muy estravagantes**, tiene los respectivos parametros que todo asistente deberia tener:

* La especificacion de que se trabaja con una **inteligencia artificial** y que pude cometer errores, la informacion puede no ser veridica.
* Siguiendo los parametros del **campo vacio** con su respectiva guia o palabra clave para buscar.
* Un **boton para buscar** y el paso entre los campos de busqueda analizis.
* Metodo apra saber que al app si esta funcionando y recibio tu peticion como un **cargando**.
* Tambien cuando la respuesta con un respectivo **documentacion** que es como el respaldo de seguiridad para aquello que se llama.

## Preguntas sin respaldo local

Cuando el asistente no encuentra información en sus documentos, primero conserva el mensaje de error habitual y consulta la API pública gratuita de DuckDuckGo para futuras preguntas. Esta búsqueda no usa la clave de OpenRouter ni realiza otra llamada a un modelo de IA, pero la API de respuestas instantáneas puede no encontrar resultados para todos los temas. La pregunta se envía a DuckDuckGo.

Si encuentra una respuesta y fuentes, se guarda en el almacenamiento local del navegador. Al repetir la misma pregunta, se muestra la respuesta guardada con sus enlaces. Si no encuentra información suficiente, se puede aportar una respuesta y una URL pública verificable desde el mismo mensaje; también quedará disponible para consultas posteriores en ese navegador.

La búsqueda automática requiere ejecutar la aplicación con `npm start` para habilitar `/api/research`. Si falla o no hay resultados, se puede abrir DuckDuckGo desde el error y agregar la información verificada manualmente.
