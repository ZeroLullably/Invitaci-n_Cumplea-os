# Karen v8

- La interfaz y la carpeta del módulo ahora se llaman Karen (`Karen/`). Los identificadores internos y las rutas `eliza/...` de Firebase se conservan para no exigir cambios en las reglas ni perder compatibilidad con los datos existentes.
- Nuevo código de acceso del panel privado: `KarenProyect01`.
- El nombre del invitado se solicita solo la primera vez y se reutiliza desde `localStorage` al navegar entre secciones o recargar.
- Se actualizaron las expresiones de bienvenida, navegación y reacciones según las imágenes solicitadas.
- Las apariciones sobre los botones de películas, canciones y confirmación solo se muestran cuando Karen está desbloqueada y ha entrado en una sesión remota.
- Las ilustraciones PNG conservan su transparencia original; no se usa fondo verde.
