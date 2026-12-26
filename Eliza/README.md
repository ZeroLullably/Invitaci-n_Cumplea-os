# Módulo Eliza — versión 2

Esta versión incorpora el acceso por código y el primer panel de expresiones:

- Botón fijo «Eliza» en la esquina inferior izquierda.
- Solicitud de código antes de mostrar los controles.
- Código configurado actualmente: `ElizaProyect01`.
- Acceso conservado durante la sesión del navegador (`sessionStorage`).
- Cuatro botones: Burlarse, Saludar, Sonreír y Enojarse.
- Cada acción muestra una Eliza pequeña con la expresión correspondiente y un mensaje breve.
- Cada enlace de navegación tiene una expresión diferente: Inicio, Detalles, Asistencia, Extras e Ingredientes.
- Los cambios permanecen aislados en `Eliza/eliza.js` y `Eliza/eliza.css`.

## Nota sobre el código

La validación es únicamente del lado del navegador. Como el sitio estático se publica en GitHub Pages, el código puede descubrirse inspeccionando los archivos JavaScript; sirve como acceso discreto para esta función visual, pero no como protección de información o acciones sensibles. No se conecta a Firebase ni modifica películas, canciones, Google Sheets o Apps Script.
