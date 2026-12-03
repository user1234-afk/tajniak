/* Konfiguracja buildu.
 * net: "local"    – wersja podglądowa: gra w tej przeglądarce (boty, kilka kart).
 *      "mqtt"     – multiplayer między telefonami przez publiczny broker MQTT, bez kont
 *                   (najszybszy start; adres brokera w mqttUrl).
 *      "firebase" – prawdziwy multiplayer między telefonami (wersja do App Store).
 *                   Wklej konfigurację swojego projektu Firebase do pola firebase.
 * unlockAll: true – płatne tryby odblokowane (testy). Przed premierą ustaw false
 *   i podłącz zakupy przez window.TJ_STORE (patrz README).
 * joinUrl: adres strony gry, który trafia do kodu QR (kod pokoju doklejany jako #KOD).
 *   Pusty = bez kodu QR, dołącza się wpisując 4 litery.
 */
window.TJ_CONFIG = {
  net: "mqtt",
  mqttUrl: "wss://broker.emqx.io:8084/mqtt",
  unlockAll: true,
  joinUrl: "https://user1234-afk.github.io/tajniak/",
  firebase: null
  /* przykład:
  firebase: {
    apiKey: "...", authDomain: "tajniak-xxx.firebaseapp.com", projectId: "tajniak-xxx",
    storageBucket: "tajniak-xxx.appspot.com", messagingSenderId: "...", appId: "..."
  } */
};
if (window.TJ_CONFIG.net === "mqtt") document.write('<script src="vendor/mqtt.min.js"><\/script>');
if (window.TJ_CONFIG.net === "firebase") {
  document.write('<script src="vendor/firebase-app-compat.js"><\/script>' +
    '<script src="vendor/firebase-auth-compat.js"><\/script>' +
    '<script src="vendor/firebase-firestore-compat.js"><\/script>');
}
