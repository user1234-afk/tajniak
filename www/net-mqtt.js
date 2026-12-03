/* Adapter MQTT — multiplayer między telefonami bez zakładania kont.
 * Każdy pokój to gałąź tematów na publicznym brokerze MQTT:
 *   tajniak/v1/<KOD>/room      – stan pokoju (gospodarz)
 *   tajniak/v1/<KOD>/p/<id>    – gracz
 *   tajniak/v1/<KOD>/a/<id>    – akcja w grze
 * Wiadomości są „retained”, więc ktoś, kto dołącza później albo odświeża stronę,
 * dostaje cały stan od razu. Włącza się w config.js: net: "mqtt". */
(function () {
  var cfg = window.TJ_CONFIG;
  if (!cfg || cfg.net !== "mqtt") return;
  if (!window.mqtt) { console.error("Brak vendor/mqtt.min.js"); return; }
  var URL = cfg.mqttUrl || "wss://broker.emqx.io:8084/mqtt";
  var P = (cfg.mqttPrefix || "tajniak/v1") + "/";
  var client = mqtt.connect(URL, {
    clientId: "tj_" + Math.random().toString(16).slice(2, 14),
    keepalive: 30, reconnectPeriod: 2000, connectTimeout: 10000, clean: true
  });
  var rooms = {}, connectedOnce = false, waiters = [];
  var R = function (c) { return rooms[c] || (rooms[c] = {room: null, p: {}, a: {}, cbs: [], sub: false, subAt: 0, t: null}); };
  var snap = function (r) { return {room: r.room, players: Object.values(r.p), acts: Object.values(r.a)}; };
  var emit = function (c) { var r = rooms[c]; if (!r || r.t) return; r.t = setTimeout(function () { r.t = null; var s = snap(r); r.cbs.forEach(function (cb) { cb(s); }); }, 40); };
  var apply = function (c, kind, id, v) {
    var r = R(c);
    if (kind === "room") r.room = v;
    else if (kind === "p") { if (v) r.p[id] = v; else delete r.p[id]; }
    else if (kind === "a" && v) r.a[id] = v;
    emit(c);
  };
  client.on("connect", function () { connectedOnce = true; waiters.splice(0).forEach(function (f) { f(); }); net.online = true; window.dispatchEvent(new Event("tj-net")); });
  client.on("close", function () { net.online = false; window.dispatchEvent(new Event("tj-net")); });
  client.on("error", function (e) { net.lastError = e && e.message; window.dispatchEvent(new Event("tj-net")); });
  client.on("message", function (topic, buf) {
    if (topic.indexOf(P) !== 0) return;
    var parts = topic.slice(P.length).split("/"), v = null;
    if (buf && buf.length) { try { v = JSON.parse(buf.toString()); } catch (e) { return; } }
    if (!rooms[parts[0]]) return;
    apply(parts[0], parts[1], parts[2], v);
  });
  var ready = function () { return connectedOnce ? Promise.resolve() : new Promise(function (res) { waiters.push(res); setTimeout(res, 10000); }); };
  var sub = function (c) { var r = R(c); if (!r.sub) { r.sub = true; r.subAt = Date.now(); client.subscribe(P + c + "/#", {qos: 1}); } return r; };
  var pub = function (topic, v) {
    return new Promise(function (res, rej) {
      client.publish(P + topic, v == null ? "" : JSON.stringify(v), {qos: 1, retain: true}, function (e) { e ? rej(e) : res(); });
    });
  };
  var net = {
    kind: "mqtt", offset: 0, online: false,
    init: async function () {
      // Osobny gracz na każdą kartę: identyfikator w sessionStorage (przetrwa odświeżenie tej karty).
      var id = null; try { id = sessionStorage.getItem("tj-id"); } catch (e) {}
      if (!id) { id = "u" + Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem("tj-id", id); } catch (e) {} }
      return id;
    },
    getRoom: async function (c) {
      await ready(); var r = sub(c);
      if (r.room) return r.room;
      var wait = Math.max(0, 2500 - (Date.now() - r.subAt));
      return new Promise(function (res) {
        var done = false, fin = function () { if (done) return; done = true; res(r.room); };
        var iv = setInterval(function () { if (r.room) { clearInterval(iv); fin(); } }, 100);
        setTimeout(function () { clearInterval(iv); fin(); }, wait);
      });
    },
    watch: function (c, cb) { var r = sub(c); r.cbs.push(cb); setTimeout(function () { cb(snap(r)); }); return function () { r.cbs = r.cbs.filter(function (x) { return x !== cb; }); }; },
    setRoom: function (c, room) { apply(c, "room", null, room); return pub(c + "/room", room); },
    putPlayer: function (c, p) { apply(c, "p", p.id, p); return pub(c + "/p/" + p.id, p); },
    delPlayer: function (c, id) { apply(c, "p", id, null); return pub(c + "/p/" + id, null); },
    addAction: function (c, a) { apply(c, "a", a.id, a); return pub(c + "/a/" + a.id, a); }
  };
  window.TJ_MQTT_NET = net;
})();
