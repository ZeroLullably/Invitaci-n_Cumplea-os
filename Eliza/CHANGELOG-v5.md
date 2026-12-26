# Eliza v5

## Cambios
- Eliza aparece al entrar a cada página con un saludo grande en el lado derecho.
- Las expresiones y mensajes asociados a la navegación actualizan el escaparate grande incluso cuando el panel privado está cerrado.
- Las reacciones del panel y las reacciones remotas utilizan el mismo escaparate y animación.
- Al pasar el cursor o enfocar «Confirmar mi asistencia», Eliza se asoma por un lado con «¿?».
- Al pasar por «Ver películas sugeridas», se asoma por encima con «jijiji».
- Al pasar por «Ver canciones sugeridas», se asoma por abajo con «:p».
- Se recortan ligeramente los bordes de las miniaturas de navegación para evitar artefactos visuales, incluido el de Detalles.
- El panel privado de Karen conserva la sesión tras recargar y añade «Cerrar sesión».
- El acceso de prueba `Prueba348` conserva la sesión en el navegador y añade «Cerrar sesión de prueba» en Ingredientes.

## Persistencia
Las sesiones de Karen y de Prueba348 se guardan como indicadores locales en el navegador (`localStorage`). No son autenticación segura de servidor; cualquier persona con acceso al navegador puede inspeccionar o borrar esos indicadores. El código y la clave privada de Google Sheets no se guardan en ellos.

## Firebase
`firebase-config.js` se conserva sin modificaciones respecto a v4.
