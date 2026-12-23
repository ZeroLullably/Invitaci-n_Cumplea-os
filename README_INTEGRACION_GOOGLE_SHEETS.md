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
