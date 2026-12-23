# Invitación de cumpleaños — paquete actualizado

Este ZIP conserva los archivos originales del sitio y añade la versión unificada de Google Apps Script.

## Archivos
- `AppsScript/Code.gs`: código completo actualizado para pegar en el editor de Google Apps Script.
- El resto de carpetas y archivos corresponden al proyecto web original.

## Importante
La corrección principal está en `AppsScript/Code.gs`. El sitio web no requiere cambios para esta corrección porque ya consulta la acción `movieGuests`.

Para aplicar el cambio:
1. Abre el proyecto de Google Apps Script vinculado a Google Sheets.
2. Reemplaza el contenido de su archivo `Código.gs` por `AppsScript/Code.gs`.
3. Configura una clave privada nueva en `setKarenApiKey()` y ejecuta esa función una sola vez.
4. Guarda y publica una nueva versión de la implementación existente, conservando su URL `/exec`.

No subas la clave privada a GitHub. Sustituye el marcador de `setKarenApiKey()` solamente dentro del editor de Apps Script.
