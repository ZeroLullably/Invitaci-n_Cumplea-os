/*
 * Configuración opcional de Firebase para la presencia de Eliza.
 * Completa los valores desde Firebase Console > Project settings > Your apps.
 * Después crea una Realtime Database, habilita Authentication > Anonymous y coloca su URL en databaseURL.
 *
 * No pegues aquí claves privadas ni secretos de servidor. La configuración web
 * de Firebase identifica el proyecto; las reglas de Realtime Database controlan
 * qué puede leer y escribir cada visitante.
 */
window.ELIZA_FIREBASE_ENABLED = true;
window.ELIZA_FIREBASE_CONFIG = {
  apiKey: "AIzaSyA6WnkdIg8XyH_PelKUZmEf6Bjusf8iFVY",
  authDomain: "cumple-b95b7.firebaseapp.com",
  databaseURL: "https://cumple-b95b7-default-rtdb.firebaseio.com",
  projectId: "cumple-b95b7",
  storageBucket: "cumple-b95b7.firebasestorage.app",
  messagingSenderId: "957041123622",
  appId: "1:957041123622:web:b80fa52947f65c0e0421e7"
};
