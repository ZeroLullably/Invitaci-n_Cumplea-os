# Integración de asignaciones con Google Sheets

## Qué conserva
- Las respuestas de Google Forms permanecen en su pestaña original.
- Apps Script crea/actualiza únicamente la pestaña `Asignaciones`.
- La pestaña pública contiene solo Nombre, Ingrediente 1 e Ingrediente 2. No incluye alergias.
- La consulta pública se habilita el 3 de enero de 2027 a las 00:00, zona UTC-6.

## Instalar Apps Script
1. Abre el proyecto de Apps Script vinculado a la hoja.
2. Sustituye el código anterior por `AppsScript/Code.gs`.
3. En `setKarenApiKey()`, cambia el texto de ejemplo por una clave aleatoria larga (mínimo 24 caracteres). No uses la clave que se compartió anteriormente.
4. Ejecuta `setKarenApiKey()` desde el editor y autoriza los permisos.
5. Implementar > Administrar implementaciones > Editar la implementación web existente > Nueva versión > Implementar.
6. Mantén el acceso de ejecución como tú y el acceso como Cualquier persona, ya que la consulta pública necesita leer las asignaciones después de la fecha. La lectura administrativa y la escritura requieren la clave.
7. Conserva la URL `/exec` existente. Si Google genera una URL distinta, actualiza `SHEETS_ENDPOINT` en `Admin/admin.js` y `PUBLIC_ENDPOINT` en `app.js`.

## Usar el panel
1. Publica los archivos de este proyecto en GitHub Pages.
2. Entra al panel privado, escribe el código de acceso y la nueva clave de Apps Script.
3. Pulsa Sincronizar Google Sheets para importar las confirmaciones.
4. Organiza ingredientes, sortea y revisa la tabla.
5. Pulsa Guardar cambios. El estado debe confirmar cuántas asignaciones se guardaron en Google Sheets.

## Nota sobre seguridad
La clave se introduce en el panel, pero el navegador necesariamente la envía al endpoint. Para un proyecto público con datos sensibles, conviene migrar la escritura a autenticación más robusta. No guardes alergias en `Asignaciones`.


## Sección Películas (actualización)
Esta versión añade `peliculas.js` y la acción `submitMovieSuggestions` a `AppsScript/Code.gs`.
Después de reemplazar el código de Apps Script, guarda y vuelve a implementar una **nueva versión** de la implementación web existente. La pestaña `Películas` se crea automáticamente al recibir la primera sugerencia. Cada invitado confirmado puede enviar hasta dos listas; cada lista admite hasta 20 películas y solo permite Disney+ o Netflix. Las filas se agregan, no se sobrescriben.


Actualización de Películas: el invitado se selecciona desde la lista de personas con asistencia confirmada. El servidor valida el nombre y limita a dos películas en total por persona; se puede guardar una y volver más tarde para agregar la segunda, o guardar ambas juntas. La pestaña `Películas` utiliza las columnas Fecha de envío, Nombre, Película y Plataforma.


### Corrección de la lista de películas
La acción `movieGuests` ahora lee directamente la columna B (nombre) y la C (asistencia) de la pestaña de respuestas. Acepta el nombre de pestaña `Respuestas del formulario 1` aunque tenga espacios al inicio o al final, y toma únicamente las respuestas afirmativas equivalentes a `Sí, asistiré`. La validación al guardar películas usa la misma regla.


### URL centralizada de Apps Script
La URL de conexión se configura únicamente en `config.js`, en la raíz de `invitacion_karen_organizada`. `app.js`, `peliculas.js` y `Admin/admin.js` leen `window.KAREN_CONFIG.SCRIPT_URL`. No elimines ni muevas `config.js`.
