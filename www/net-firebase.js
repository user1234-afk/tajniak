/* Adapter Firebase (Firestore + anonimowe logowanie) — prawdziwy multiplayer między telefonami.
 * Działa tylko, gdy w config.js ustawisz net: "firebase" i wkleisz konfigurację projektu Firebase.
 * Wymaga skryptów vendor/firebase-*-compat.js (ładowane niżej tylko w tym trybie). */
(function () {
  var cfg = window.TJ_CONFIG;
  if (!cfg || cfg.net !== "firebase" || !cfg.firebase) return;
  if (!window.firebase) { console.error("Brak SDK Firebase w www/vendor"); return; }
  firebase.initializeApp(cfg.firebase);
  var db = firebase.firestore(), auth = firebase.auth();
  var net = {
    kind: "firebase",
    offset: 0,
    init: async function () {
      var cred = auth.currentUser ? {user: auth.currentUser} : await auth.signInAnonymously();
      var uid = cred.user.uid;
      try { // wyrównanie zegara telefonu do zegara serwera
        var ref = db.doc("clock/" + uid), t0 = Date.now();
        await ref.set({t: firebase.firestore.FieldValue.serverTimestamp()});
        var s = await ref.get({source: "server"}), t1 = Date.now();
        net.offset = s.data().t.toMillis() - (t0 + t1) / 2;
      } catch (e) { net.offset = 0; }
      return uid;
    },
    getRoom: async function (c) { var s = await db.doc("rooms/" + c).get(); return s.exists ? s.data() : null; },
    watch: function (c, cb) {
      var room = null, p = {}, a = {};
      var emit = function () { cb({room: room, players: Object.values(p), acts: Object.values(a)}); };
      var u1 = db.doc("rooms/" + c).onSnapshot(function (s) { room = s.exists ? s.data() : null; emit(); });
      var u2 = db.collection("rooms/" + c + "/p").onSnapshot(function (s) { p = {}; s.forEach(function (d) { p[d.id] = d.data(); }); emit(); });
      var u3 = db.collection("rooms/" + c + "/a").onSnapshot(function (s) { a = {}; s.forEach(function (d) { a[d.id] = d.data(); }); emit(); });
      return function () { u1(); u2(); u3(); };
    },
    setRoom: function (c, r) { return db.doc("rooms/" + c).set(r); },
    putPlayer: function (c, p) { return db.doc("rooms/" + c + "/p/" + p.id).set(p); },
    delPlayer: function (c, id) { return db.doc("rooms/" + c + "/p/" + id).delete(); },
    addAction: function (c, a) { return db.doc("rooms/" + c + "/a/" + a.id).set(a); }
  };
  window.TJ_FIREBASE_NET = net;
})();
