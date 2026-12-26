/*
 * Configuración opcional de Firebase para la presencia de Eliza.
 * Completa los valores desde Firebase Console > Project settings > Your apps.
 * Después crea una Realtime Database, habilita Authentication > Anonymous y coloca su URL en databaseURL.
 *
 * No pegues aquí claves privadas ni secretos de servidor. La configuración web
 * de Firebase identifica el proyecto; las reglas de Realtime Database controlan
 * qué puede leer y escribir cada visitante.
 */
window.ELIZA_FIREBASE_ENABLED = false;
window.ELIZA_FIREBASE_CONFIG = {
  apiKey: "PEGA_AQUI_TU_API_KEY",
  authDomain: "TU_PROYECTO.firebaseapp.com",
  databaseURL: "https://TU_PROYECTO-default-rtdb.firebaseio.com",
  projectId: "TU_PROYECTO",
  storageBucket: "TU_PROYECTO.firebasestorage.app",
  messagingSenderId: "TU_MESSAGING_SENDER_ID",
  appId: "TU_APP_ID"
};
