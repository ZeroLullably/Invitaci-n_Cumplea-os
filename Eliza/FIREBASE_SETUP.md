# Configuración de Firebase para Eliza

La aplicación utiliza Firebase Authentication anónima y Realtime Database. La configuración web está en `firebase-config.js`.

## Reglas de Realtime Database

Publica estas reglas para permitir que cada visitante administre su propia presencia, lea la lista de presencia y reciba reacciones en su propia sesión. Las reacciones visuales pueden ser enviadas por cualquier usuario autenticado; son únicamente efectos visuales.

```json
{
  "rules": {
    "eliza": {
      "presence": {
        ".read": "auth != null",
        "$uid": {
          "$sessionId": {
            ".write": "auth != null && auth.uid === $uid"
          }
        }
      },
      "reactions": {
        "$uid": {
          "$sessionId": {
            ".read": "auth != null && auth.uid === $uid",
            ".write": "auth != null"
          }
        }
      }
    }
  }
}
```

## Funcionamiento

- Cada pestaña obtiene un identificador de sesión en `sessionStorage`.
- La lista muestra las otras pestañas conectadas.
- El botón `Elegir` selecciona una sesión y `Entrar a la sesión` envía la aparición de Eliza.
- Una vez dentro, los cuatro botones de reacción envían eventos visuales a esa pestaña.
- La sesión receptora escucha únicamente su propio canal de reacciones.

**Nota de privacidad y seguridad:** las reacciones son efectos visuales sin permisos administrativos. Las reglas permiten a cualquier usuario autenticado escribir reacciones visuales a una sesión; no utilices este canal para datos privados ni acciones sensibles. El código de acceso de Eliza es una barrera de interfaz, no autenticación de servidor.
