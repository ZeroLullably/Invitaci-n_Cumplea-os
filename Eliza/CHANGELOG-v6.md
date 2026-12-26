# Eliza v6

- La aparición grande de Eliza ahora es temporal: saluda al cargar y se oculta sola; también aparece temporalmente al pasar o pulsar los enlaces de navegación y al ejecutar reacciones.
- Se retiraron las miniaturas de Eliza de los botones de navegación.
- Se añadió «Salir de la sesión de Eliza» cuando Eliza está visitando a una persona.
- Al salir, se desactiva el modo remoto y se puede elegir otra sesión.
- El campo de mensaje personalizado solo aparece mientras Eliza está dentro de una sesión. El texto se envía junto con la expresión del botón de reacción seleccionado.
- Se recortaron pequeños fragmentos laterales de la expresión sorprendida usada en Detalles.
- No se modificó `firebase-config.js`, las reglas de Firebase ni Google Apps Script.
- No se implementó todavía el nombre de visitante; requiere ampliar el registro de presencia en Firebase y se hará en una etapa separada.
