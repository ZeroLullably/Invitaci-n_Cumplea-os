# Invitación de Karen — estructura organizada

## Archivos y carpetas
- `index.html`: invitación pública.
- `styles.css`: estilos generales de la página pública.
- `app.js`: contador de la invitación.
- `Admin/index.html`: panel privado.
- `Admin/admin.css`: estilos del panel.
- `Admin/admin.js`: sincronización, sorteo, guardado y prueba individual.
- `Tarjetas/tarjetas.css`: apariencia de las tarjetas.
- `Tarjetas/tarjetas.js`: construcción de la tarjeta individual.
- `assets/fonts/`: tipografías locales.
- `assets/images/`: fondos, sello y recursos gráficos.

## Publicación en GitHub Pages
Mantén exactamente las mayúsculas de `Admin` y `Tarjetas`. Sube el contenido completo conservando esta estructura. La página pública se abre en `/`; el panel en `/Admin/`.

## Nota de seguridad
El código de acceso del panel sigue siendo una comprobación en JavaScript del navegador, igual que en v46. No es autenticación segura: cualquier persona con acceso al repositorio público puede inspeccionar el código. No guardes contraseñas ni claves reales dentro de los archivos.

## Datos
El panel conserva el almacenamiento local del navegador y el endpoint de Apps Script configurado en v46. Los datos guardados en `localStorage` se comparten entre la página raíz y `/Admin/` porque usan el mismo origen.
