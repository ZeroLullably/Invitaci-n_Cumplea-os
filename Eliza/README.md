# Módulo Eliza — versión 3

Esta versión corrige el recorte de varias expresiones y mueve las reacciones grandes al espacio libre del lado derecho de la pantalla.

## Cambios visuales
- Las cuatro reacciones del panel aparecen grandes en el lado derecho de la página.
- Se limpiaron recortes que dejaban fragmentos de otras caritas y manchas en algunas expresiones.
- Los cinco enlaces de navegación conservan una expresión distinta:
  - Inicio: sparkle
  - Detalles: surprised
  - Asistencia: content
  - Extras: mischievous
  - Ingredientes: thinking

## Presencia en tiempo real
Se añadió una primera integración con Firebase Realtime Database:
- Registra cada pestaña como una sesión anónima.
- Actualiza la presencia al navegar entre las páginas.
- Detecta otras sesiones conectadas.
- Muestra cuántas sesiones hay y en qué sección está cada una.
- El botón «Entrar» selecciona una sesión como objetivo de Eliza. En esta versión todavía no envía acciones visuales a la pantalla de esa persona; primero se debe conectar Firebase y comprobar la presencia entre dos dispositivos.

## Configuración necesaria de Firebase
La detección entre dispositivos no funcionará hasta completar la configuración:

1. Crea un proyecto en Firebase Console.
2. Agrega una aplicación web y copia su configuración.
3. En Authentication > Sign-in method, habilita **Anonymous**.
4. En Realtime Database, crea una base de datos y copia su URL.
5. Abre `Eliza/firebase-config.js` y reemplaza los valores de ejemplo. Al final cambia `ELIZA_FIREBASE_ENABLED` a `true`.
6. En Realtime Database > Rules, coloca estas reglas:

```json
{
  "rules": {
    "eliza": {
      "presence": {
        ".read": "auth != null",
        "$uid": {
          ".write": "auth != null && auth.uid === $uid"
        }
      }
    }
  }
}
```

Estas reglas permiten que cada sesión anónima escriba únicamente su propia presencia. Los usuarios autenticados anónimamente pueden leer la lista para mostrar el número y la sección de los invitados conectados. No se guardan nombres, correos ni datos personales.

7. Publica la rama experimental en GitHub Pages. Abre la invitación en dos navegadores o dispositivos distintos. Entra al panel de Eliza con el código y verifica que aparezcan las dos sesiones.

## Alcance actual y siguiente paso
El botón «Entrar» de la lista selecciona la sesión objetivo. La entrada remota visible (hacer que Eliza aparezca en la pantalla seleccionada) se añadirá después de validar que la presencia funciona correctamente y de definir una vía segura para enviar ese evento. El código de acceso de Eliza sigue siendo una comprobación visual del lado del navegador, no una barrera de seguridad para operaciones privadas.

El módulo continúa aislado en `Eliza/`. No modifica Apps Script, Google Sheets, Spotify, películas ni asignaciones.
