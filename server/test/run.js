'use strict';
// Testy: wszystkie sprawy, rozdawanie faktów i pełna rozgrywka przez HTTP na przyspieszonym zegarze.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const MINUTE = 120;
process.env.TAJNIAK_MINUTE_MS = String(MINUTE);
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tajniak-')), 'test.db');

const G = require('../src/game');
const { server } = require('../src/server');
const scenarios = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'scenariusze.json'), 'utf8')).sprawy;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function allStrings(o, out = []) {
  if (typeof o === 'string') out.push(o);
  else if (Array.isArray(o)) o.forEach((x) => allStrings(x, out));
  else if (o && typeof o === 'object') Object.values(o).forEach((x) => allStrings(x, out));
  return out;
}

// 1. Każda sprawa renderuje się bez pozostałych tokenów, z graczami i bez.
const names = [['Kuba', 'm'], ['Ola', 'f'], ['Marcin', 'm'], ['Zuza', 'f'], ['Bartek', 'm'], ['Ania', 'f'], ['Natalia', 'f'], ['Jan', 'm']];
for (const sc of scenarios) {
  for (const n of [3, 5, 8]) {
    for (const pas of [true, false]) {
      const players = names.slice(0, n).map(([name, gender], i) => ({ id: 'p' + i, name, gender }));
      const { rendered, roles, hands } = G.startGame({ scenario: sc, players, playersAsSuspects: pas });
      for (const s of allStrings(rendered)) assert.ok(!/\{S\d/.test(s), `${sc.id}: token w "${s}"`);
      const nameSet = rendered.podejrzani.map((p) => p.name.toLowerCase());
      assert.equal(new Set(nameSet).size, nameSet.length, `${sc.id}: powtórzone imiona`);
      if (pas) assert.equal(rendered.podejrzani.filter((p) => p.playerId).length, Math.min(n, sc.podejrzani.length));
      else assert.equal(rendered.podejrzani.filter((p) => p.playerId).length, 0);
      assert.equal(Object.values(roles).filter((r) => r === 'tajniak').length, 1);
      assert.equal(Object.values(roles).filter((r) => r === 'geniusz').length, 1);
      const counts = new Array(rendered.fakty.length).fill(0);
      for (const h of Object.values(hands)) {
        assert.equal(new Set(h).size, h.length, `${sc.id}: ten sam fakt dwa razy u gracza`);
        h.forEach((i) => counts[i]++);
      }
      assert.ok(counts.every((c) => c === 2), `${sc.id}: każdy fakt ma 2 osoby (${counts})`);
    }
  }
}
console.log(`✓ ${scenarios.length} spraw renderuje się poprawnie (3/5/8 graczy, z graczami i bez)`);

// Formy płci: gracz-kobieta w miejscu męskiej postaci dostaje żeńskie formy.
{
  const sc = scenarios.find((s) => s.id === 'L01');
  const slots = { S1: { name: 'Ola', gender: 'f' }, S2: { name: 'Zosia', gender: 'f' }, S3: { name: 'Bartek', gender: 'm' }, S4: { name: 'Natalia', gender: 'f' } };
  const t = G.renderText(sc.fakty[0].text, slots);
  assert.ok(t.startsWith('Ola od 22:00 do 22:45 stała na balkonie'), t);
  assert.ok(t.includes('było ją widać'), t);
  console.log('✓ formy męskie/żeńskie działają');
}

// 2. Pełna gra przez HTTP.
async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, p, body, token) => {
    const res = await fetch(base + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Player-Token': token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  };

  assert.equal((await call('GET', '/health')).json.scenarios, 60);
  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.ok((await page.text()).includes('TAJNIAK'));
  assert.equal((await fetch(base + '/manifest.webmanifest')).status, 200);
  console.log('✓ wersja w przeglądarce jest serwowana pod /');

  const host = (await call('POST', '/api/games', { name: 'Kuba', gender: 'm' })).json;
  assert.match(host.code, /^[A-Z0-9]{4}$/);
  const code = host.code;
  const ps = [{ ...host, name: 'Kuba' }];
  for (const [name, gender] of [['Ola', 'f'], ['Marcin', 'm'], ['Zuza', 'f'], ['Bartek', 'm']]) {
    const r = await call('POST', `/api/games/${code.toLowerCase()}/join`, { name, gender });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    ps.push({ ...r.json, name });
  }
  assert.equal((await call('POST', `/api/games/${code}/join`, { name: 'ola', gender: 'f' })).json.error, 'name_taken');
  assert.equal((await call('POST', `/api/games/ZZZZ/join`, { name: 'X', gender: 'f' })).status, 404);
  assert.equal((await call('GET', `/api/games/${code}`, null, 'zly')).status, 401);
  assert.equal((await call('POST', `/api/games/${code}/start`, {}, ps[1].token)).json.error, 'not_host');

  let s = (await call('POST', `/api/games/${code}/settings`, { level: 'ekspert', playersAsSuspects: true, durationMinutes: 20 }, host.token)).json;
  assert.equal(s.level, 'ekspert');
  assert.equal(s.players.length, 5);

  s = (await call('POST', `/api/games/${code}/start`, {}, host.token)).json;
  assert.equal(s.status, 'playing');
  assert.equal((await call('POST', `/api/games/${code}/join`, { name: 'Spóźniony', gender: 'm' })).json.error, 'started');

  const views = {};
  for (const p of ps) views[p.playerId] = (await call('GET', `/api/games/${code}`, null, p.token)).json;
  const byRole = (r) => ps.find((p) => views[p.playerId].game.myRole === r);
  const tajniak = byRole('tajniak');
  const geniusz = byRole('geniusz');
  assert.ok(tajniak && geniusz);
  for (const p of ps) {
    const v = views[p.playerId];
    const raw = JSON.stringify(v);
    assert.ok(v.game.myFacts.length >= 1, 'każdy ma fakty');
    if (p !== tajniak) assert.ok(!raw.includes(v.game.secret?.fakeFact ?? '§§') && v.game.secret?.kind !== 'tajniak');
    if (p !== tajniak) assert.ok(!raw.includes('"solution"'), 'rozwiązanie wycieka do ' + p.name);
    assert.equal(v.game.envelopes[0].text !== null, true, 'koperta A otwarta');
    assert.equal(v.game.envelopes[1].text, null, 'koperta B zamknięta');
  }
  const tv = views[tajniak.playerId].game.secret;
  assert.equal(tv.canShoot, false);
  assert.equal((await call('POST', `/api/games/${code}/shot`, { targetPlayerId: geniusz.playerId }, tajniak.token)).json.error, 'too_early');
  assert.equal(views[geniusz.playerId].game.secret.hints[0].text, null);

  await sleep(MINUTE * 2.2);
  const gv = (await call('GET', `/api/games/${code}`, null, geniusz.token)).json.game.secret;
  assert.ok(gv.hints[0].text, 'podpowiedź z 2. minuty');
  assert.equal((await call('POST', `/api/games/${code}/shot`, { targetPlayerId: geniusz.playerId }, ps.find((p) => p !== tajniak).token)).json.error, 'not_tajniak');
  const shotRes = await call('POST', `/api/games/${code}/shot`, { targetPlayerId: geniusz.playerId }, tajniak.token);
  assert.equal(shotRes.status, 200, JSON.stringify(shotRes.json));
  assert.equal(shotRes.json.game.secret.shotHit, true);
  assert.equal((await call('POST', `/api/games/${code}/shot`, { targetPlayerId: geniusz.playerId }, tajniak.token)).json.error, 'already_shot');

  await sleep(MINUTE * 2.2);
  const caseId = views[host.playerId].game.caseId;
  const sc = scenarios.find((x) => x.id === caseId);
  const g2 = (await call('GET', `/api/games/${code}`, null, geniusz.token)).json.game;
  assert.ok(g2.envelopes[1].text, 'koperta B po 3 minutach');
  const hint4 = g2.secret.hints[1].text;
  assert.ok(hint4 && !hint4.includes('{'));
  const poisonedRaw = sc.zatrute_podpowiedzi[0].text.replace(/\{S\d+[^}]*\}/g, '');
  assert.ok(hint4.includes(poisonedRaw.slice(-12)), `po trafieniu podpowiedź zatruta: ${hint4}`);
  const detektyw = ps.find((p) => p !== tajniak && p !== geniusz);
  assert.equal((await call('GET', `/api/games/${code}`, null, detektyw.token)).json.game.shot.superHint, null);

  // Głosowanie: wszyscy wskazują prawdziwe rozwiązanie.
  const sol = sc.rozwiazanie;
  assert.equal((await call('POST', `/api/games/${code}/vote`, { kto: 'S99', jak: sol.jak, dlaczego: sol.dlaczego }, host.token)).json.error, 'bad_vote');
  let last;
  for (const p of ps) last = (await call('POST', `/api/games/${code}/vote`, { kto: sol.kto, jak: sol.jak, dlaczego: sol.dlaczego }, p.token)).json;
  assert.equal(last.status, 'finished');
  assert.equal(last.result.winner, 'detektywi');
  assert.equal(last.result.score, 3);
  assert.equal(last.result.tajniak, tajniak.name);
  assert.equal(last.result.geniusz, geniusz.name);
  assert.equal(last.result.shot.hit, true);
  console.log(`✓ pełna runda (${caseId}): role, koperty, podpowiedzi, trafiony strzał, głosowanie, wynik`);

  // Druga runda: pudło Tajniaka i superpodpowiedź; koniec czasu kończy grę.
  await call('POST', `/api/games/${code}/lobby`, {}, host.token);
  await call('POST', `/api/games/${code}/settings`, { level: 'łatwa', playersAsSuspects: false, durationMinutes: 10 }, host.token);
  s = (await call('POST', `/api/games/${code}/start`, {}, host.token)).json;
  assert.equal(s.status, 'playing');
  assert.ok(s.game.suspects.every((x) => !x.isPlayer));
  assert.notEqual(s.game.caseId, caseId);
  const v2 = {};
  for (const p of ps) v2[p.playerId] = (await call('GET', `/api/games/${code}`, null, p.token)).json;
  const t2 = ps.find((p) => v2[p.playerId].game.myRole === 'tajniak');
  const notG = ps.find((p) => p !== t2 && v2[p.playerId].game.myRole === 'detektyw');
  await sleep(MINUTE * 2.1);
  const miss = (await call('POST', `/api/games/${code}/shot`, { targetPlayerId: notG.playerId }, t2.token)).json;
  assert.equal(miss.game.secret.shotHit, false);
  const dv = (await call('GET', `/api/games/${code}`, null, notG.token)).json;
  assert.ok(dv.game.shot.missed && dv.game.shot.superHint, 'superpodpowiedź po pudle');
  await sleep(MINUTE * 8.2);
  const end = (await call('GET', `/api/games/${code}`, null, notG.token)).json;
  assert.equal(end.status, 'finished', 'koniec czasu kończy rundę');
  assert.equal(end.result.winner, 'tajniak');
  console.log('✓ druga runda: postacie zamiast graczy, pudło + superpodpowiedź, koniec czasu');

  // Wyjście hosta z lobby przekazuje hosta dalej.
  await call('POST', `/api/games/${code}/lobby`, {}, host.token);
  assert.equal((await call('POST', `/api/games/${code}/leave`, {}, host.token)).json.ok, true);
  const after = (await call('GET', `/api/games/${code}`, null, ps[1].token)).json;
  assert.equal(after.players.length, 4);
  assert.equal(after.me.isHost, true);
  console.log('✓ wyjście z lobby i przekazanie hosta');

  server.close();
  console.log('WSZYSTKIE TESTY ZALICZONE');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
