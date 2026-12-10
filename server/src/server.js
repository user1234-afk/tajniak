'use strict';
// Serwer HTTP gry Tajniak. Uruchom: node src/server.js (Node 22.5 lub nowszy).

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('./db');
const G = require('./game');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'tajniak.db');
const MINUTE_MS = Number(process.env.TAJNIAK_MINUTE_MS || 60000); // do testów można skrócić „minutę”
const SCENARIOS_PATH = process.env.SCENARIOS_PATH || path.join(__dirname, '..', 'data', 'scenariusze.json');
const MAX_PLAYERS = 10;
const MIN_PLAYERS = 3;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const scenarios = JSON.parse(fs.readFileSync(SCENARIOS_PATH, 'utf8')).sprawy;
const store = openDb(DB_PATH);

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const fail = (status, code, message) => { throw new ApiError(status, code, message); };

function newCode() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
    if (!store.getGame(c)) return c;
  }
  fail(503, 'no_codes', 'Brak wolnych kodów, spróbuj za chwilę.');
}

function cleanName(raw) {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (name.length < 1 || name.length > 20) fail(400, 'bad_name', 'Imię musi mieć od 1 do 20 znaków.');
  if (/[{}|]/.test(name)) fail(400, 'bad_name', 'Imię nie może zawierać znaków { } |.');
  return name;
}
function cleanGender(raw) {
  if (raw !== 'm' && raw !== 'f') fail(400, 'bad_gender', 'Wybierz płeć: m albo f.');
  return raw;
}

function auth(req, code) {
  const token = req.headers['x-player-token'];
  if (!token) fail(401, 'no_token', 'Brak tokenu gracza.');
  const me = store.playerByToken(String(token));
  if (!me || me.game_code !== code) fail(401, 'bad_token', 'Nie jesteś w tej grze.');
  return me;
}

function loadGame(code) {
  const game = store.getGame(code);
  if (!game) fail(404, 'no_game', 'Nie ma gry o takim kodzie.');
  return game;
}

// Kończy rundę, gdy minął czas albo wszyscy zagłosowali.
function settle(code, now) {
  const game = store.getGame(code);
  if (!game || game.status !== 'playing') return;
  const players = store.players(code);
  const timeUp = now >= game.started_at + game.duration_min * MINUTE_MS;
  const allVoted = players.length > 0 && players.every((p) => p.vote);
  if (timeUp || allVoted) store.finish(code, G.computeResult(game, players), now);
}

function newPlayer(code, name, gender, now) {
  const p = { id: crypto.randomUUID(), token: crypto.randomBytes(24).toString('base64url'), gameCode: code, name, gender, now };
  store.addPlayer(p);
  return p;
}

function stateFor(code, me, now) {
  settle(code, now);
  const game = store.getGame(code);
  const players = store.players(code);
  const fresh = players.find((p) => p.id === me.id) || me;
  return G.viewFor(game, players, fresh, now, MINUTE_MS);
}

const routes = [];
const route = (method, pattern, handler) => routes.push({ method, re: new RegExp('^' + pattern + '$', 'i'), handler });

route('GET', '/health', () => ({ ok: true, scenarios: scenarios.length, games: store.countGames() }));

route('POST', '/api/games', ({ body, now }) => {
  const name = cleanName(body.name);
  const gender = cleanGender(body.gender);
  return store.tx(() => {
    const code = newCode();
    const id = crypto.randomUUID();
    store.createGame(code, id, now);
    const token = crypto.randomBytes(24).toString('base64url');
    store.addPlayer({ id, token, gameCode: code, name, gender, now });
    return { code, playerId: id, token };
  });
});

route('POST', '/api/games/([A-Z0-9]{4})/join', ({ params: [code], body, now }) => {
  const name = cleanName(body.name);
  const gender = cleanGender(body.gender);
  return store.tx(() => {
    const game = loadGame(code);
    if (game.status !== 'lobby') fail(409, 'started', 'Ta gra już trwa. Poczekaj na następną rundę.');
    const players = store.players(code);
    if (players.length >= MAX_PLAYERS) fail(409, 'full', `W grze może być najwyżej ${MAX_PLAYERS} osób.`);
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) fail(409, 'name_taken', 'Ktoś już ma takie imię. Dodaj inicjał.');
    const p = newPlayer(code, name, gender, now);
    return { code, playerId: p.id, token: p.token };
  });
});

route('GET', '/api/games/([A-Z0-9]{4})', ({ req, params: [code], now }) => {
  loadGame(code);
  const me = auth(req, code);
  store.touch(me.id, now);
  return stateFor(code, me, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/settings', ({ req, params: [code], body, now }) => {
  const game = loadGame(code);
  const me = auth(req, code);
  if (me.id !== game.host_id) fail(403, 'not_host', 'Tylko host zmienia ustawienia.');
  if (game.status !== 'lobby') fail(409, 'started', 'Ustawienia zmienisz w lobby.');
  const level = body.level ?? game.level;
  if (!G.LEVELS.includes(level)) fail(400, 'bad_level', 'Nieznany poziom.');
  const pas = body.playersAsSuspects ?? !!game.players_as_suspects;
  const dur = Number(body.durationMinutes ?? game.duration_min);
  if (!Number.isInteger(dur) || dur < 10 || dur > 40) fail(400, 'bad_duration', 'Czas rundy: od 10 do 40 minut.');
  store.saveSettings(code, level, !!pas, dur, now);
  return stateFor(code, me, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/start', ({ req, params: [code], now }) => {
  const result = store.tx(() => {
    const game = loadGame(code);
    const me = auth(req, code);
    if (me.id !== game.host_id) fail(403, 'not_host', 'Tylko host zaczyna grę.');
    if (game.status !== 'lobby') fail(409, 'started', 'Gra już trwa.');
    const players = store.players(code);
    if (players.length < MIN_PLAYERS) fail(409, 'too_few', `Potrzeba co najmniej ${MIN_PLAYERS} graczy.`);
    const pool = scenarios.filter((s) => s.poziom === game.level);
    let fresh = pool.filter((s) => !game.played.includes(s.id));
    if (fresh.length === 0) fresh = pool;
    const scenario = fresh[crypto.randomInt(fresh.length)];
    const { rendered, roles, hands } = G.startGame({ scenario, players, playersAsSuspects: !!game.players_as_suspects });
    store.start(code, rendered, now, [...game.played, scenario.id], now);
    for (const p of players) store.setPlayerRound(p.id, roles[p.id], hands[p.id]);
    return me;
  });
  return stateFor(code, result, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/shot', ({ req, params: [code], body, now }) => {
  settle(code, now);
  const game = loadGame(code);
  const me = auth(req, code);
  if (game.status !== 'playing') fail(409, 'not_playing', 'Runda się nie toczy.');
  if (me.role !== 'tajniak') fail(403, 'not_tajniak', 'Strzelać może tylko Tajniak.');
  if (G.minutesElapsed(game, now, MINUTE_MS) < G.SHOT_FROM_MINUTE) fail(409, 'too_early', 'Strzał możliwy od 2. minuty.');
  const players = store.players(code);
  const target = players.find((p) => p.id === body.targetPlayerId);
  if (!target || target.id === me.id) fail(400, 'bad_target', 'Wybierz innego gracza.');
  const shot = { by: me.id, target: target.id, hit: target.role === 'geniusz', at: now };
  if (!store.takeShot(code, shot, now)) fail(409, 'already_shot', 'Strzał już padł.');
  return stateFor(code, me, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/vote', ({ req, params: [code], body, now }) => {
  settle(code, now);
  const game = loadGame(code);
  const me = auth(req, code);
  if (game.status !== 'playing') fail(409, 'not_playing', 'Głosowanie jest zamknięte.');
  const c = game.case;
  if (!c.podejrzani.some((p) => p.slot === body.kto)) fail(400, 'bad_vote', 'Wybierz podejrzanego.');
  if (!c.jak.includes(body.jak)) fail(400, 'bad_vote', 'Wybierz sposób.');
  if (!c.dlaczego.includes(body.dlaczego)) fail(400, 'bad_vote', 'Wybierz motyw.');
  store.vote(me.id, { kto: body.kto, jak: body.jak, dlaczego: body.dlaczego, at: now });
  return stateFor(code, me, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/finish', ({ req, params: [code], now }) => {
  const game = loadGame(code);
  const me = auth(req, code);
  if (me.id !== game.host_id) fail(403, 'not_host', 'Tylko host kończy rundę.');
  if (game.status === 'playing') store.finish(code, G.computeResult(game, store.players(code)), now);
  return stateFor(code, me, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/lobby', ({ req, params: [code], now }) => {
  const game = loadGame(code);
  const me = auth(req, code);
  if (me.id !== game.host_id) fail(403, 'not_host', 'Tylko host zaczyna nową rundę.');
  if (game.status === 'playing') fail(409, 'playing', 'Najpierw zakończ rundę.');
  store.toLobby(code, now);
  return stateFor(code, me, now);
});

route('POST', '/api/games/([A-Z0-9]{4})/leave', ({ req, params: [code], now }) => {
  store.tx(() => {
    const game = loadGame(code);
    const me = auth(req, code);
    if (game.status === 'playing') fail(409, 'playing', 'Nie można wyjść w trakcie rundy.');
    store.removePlayer(me.id);
    const rest = store.players(code);
    if (rest.length === 0) store.db.prepare('DELETE FROM games WHERE code = ?').run(code);
    else if (game.host_id === me.id) store.setHost(code, rest[0].id, now);
  });
  return { ok: true };
});

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 16 * 1024) {
        reject(new ApiError(413, 'too_big', 'Za duże zapytanie.'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(v && typeof v === 'object' ? v : {});
      } catch {
        reject(new ApiError(400, 'bad_json', 'Niepoprawny JSON.'));
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

// Wersja na telefon w przeglądarce (folder public/).
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
  '/icon.png': ['icon.png', 'image/png'],
  '/apple-touch-icon.png': ['icon.png', 'image/png'],
  '/favicon.ico': ['icon.png', 'image/png'],
};
function serveStatic(req, res, pathname) {
  const entry = req.method === 'GET' && STATIC[pathname];
  if (!entry) return false;
  const file = path.join(PUBLIC_DIR, entry[0]);
  if (!fs.existsSync(file)) return false;
  const body = fs.readFileSync(file);
  res.writeHead(200, { 'Content-Type': entry[1], 'Content-Length': body.length, 'Cache-Control': entry[0] === 'icon.png' ? 'public, max-age=86400' : 'no-cache' });
  res.end(body);
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const now = Date.now();
  if (serveStatic(req, res, url.pathname)) return;
  try {
    const match = routes.find((r) => r.method === req.method && r.re.test(url.pathname));
    if (!match) fail(404, 'not_found', 'Nie ma takiego adresu.');
    const params = url.pathname.match(match.re).slice(1).map((s) => s.toUpperCase());
    const body = req.method === 'POST' ? await readBody(req) : {};
    send(res, 200, await match.handler({ req, url, params, body, now }));
  } catch (e) {
    if (e instanceof ApiError) send(res, e.status, { error: e.code, message: e.message });
    else {
      console.error(e);
      send(res, 500, { error: 'server', message: 'Błąd serwera.' });
    }
  }
});

// Sprzątanie gier starszych niż 24 h.
setInterval(() => store.deleteOlderThan(Date.now() - 24 * 3600 * 1000), 15 * 60 * 1000).unref();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Tajniak serwer działa: http://${HOST}:${PORT}  (spraw: ${scenarios.length}, baza: ${DB_PATH})`);
  });
}

module.exports = { server, store };
