'use strict';
// Logika gry Tajniak: podstawianie imion, rozdawanie ról i faktów, widok stanu dla każdego gracza.

const LEVELS = ['łatwa', 'średnia', 'trudna', 'ekspert'];
const ENVELOPE_MINUTES = { A: 0, B: 3, C: 6 };
const HINT_MINUTES = [2, 4, 6, 8];
const SHOT_FROM_MINUTE = 2;

// Zapasowe imiona, gdy domyślne imię postaci pokrywa się z imieniem gracza.
const SPARE_NAMES = {
  m: ['Ignacy', 'Leon', 'Bruno', 'Teodor', 'Witold', 'Kajetan', 'Florian', 'Józef'],
  f: ['Halina', 'Jadwiga', 'Celina', 'Bogna', 'Irena', 'Wiesława', 'Lucyna', 'Helena'],
};

function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Zamienia {S3} na imię i {S3:był|była} na formę wg płci osoby w miejscu S3.
function renderText(text, slots) {
  if (typeof text !== 'string') return text;
  return text.replace(/\{(S\d+)(?::([^|{}]*)\|([^{}]*))?\}/g, (whole, slot, m, f) => {
    const s = slots[slot];
    if (!s) return whole;
    if (m === undefined) return s.name;
    return s.gender === 'f' ? f : m;
  });
}

function roleText(role, gender) {
  const [m, f] = String(role).split('|');
  return gender === 'f' ? (f ?? m) : m;
}

// Przypisuje graczy do miejsc S1, S2… (jeśli host tak chce), resztę wypełnia postaciami.
function assignSlots(scenario, players, playersAsSuspects, rand = Math.random) {
  const suspects = scenario.podejrzani;
  const slots = {};
  const chosen = playersAsSuspects ? shuffle(players, rand).slice(0, suspects.length) : [];
  const slotOrder = shuffle(suspects.map((s) => s.slot), rand);
  const used = new Set(players.map((p) => p.name.trim().toLowerCase()));
  chosen.forEach((p, i) => {
    slots[slotOrder[i]] = { name: p.name, gender: p.gender, playerId: p.id };
  });
  for (const s of suspects) {
    if (slots[s.slot]) continue;
    let name = s.domyslne_imie;
    if (used.has(name.toLowerCase())) {
      name = (SPARE_NAMES[s.plec] || SPARE_NAMES.m).find((n) => !used.has(n.toLowerCase())) || name + ' (postać)';
    }
    used.add(name.toLowerCase());
    slots[s.slot] = { name, gender: s.plec, playerId: null };
  }
  return slots;
}

function renderCase(sc, slots) {
  const r = (t) => renderText(t, slots);
  const item = (x) => ({ text: r(x.text), eliminuje: x.eliminuje, mylacy: !!x.mylacy, klamie: !!x.klamie });
  return {
    id: sc.id,
    poziom: sc.poziom,
    tytul: sc.tytul,
    teczka: r(sc.teczka),
    podejrzani: sc.podejrzani.map((p) => {
      const s = slots[p.slot];
      return {
        slot: p.slot,
        name: s.name,
        gender: s.gender,
        playerId: s.playerId,
        rola: roleText(p.rola, s.gender),
        cechy: Object.entries(p.cechy || {}).map(([k, v]) => ({ label: k.replace(/_/g, ' '), value: String(v) })),
      };
    }),
    jak: sc.jak.slice(),
    dlaczego: sc.dlaczego.slice(),
    fakty: sc.fakty.map(item),
    falszywyFakt: item(sc.falszywy_fakt),
    koperty: Object.fromEntries(Object.entries(sc.koperty).map(([k, v]) => [k, item(v)])),
    podpowiedzi: sc.podpowiedzi.map((h) => r(h.text)),
    zatrute: sc.zatrute_podpowiedzi.map((h) => r(h.text)),
    superpodpowiedz: r(sc.superpodpowiedz.text),
    argumenty: sc.argumenty_tajniaka.map(r),
    rozwiazanie: {
      kto: sc.rozwiazanie.kto,
      ktoName: slots[sc.rozwiazanie.kto].name,
      jak: sc.rozwiazanie.jak,
      dlaczego: sc.rozwiazanie.dlaczego,
      opis: r(sc.rozwiazanie.opis),
      tok: r(sc.rozwiazanie.tok_rozumowania),
    },
  };
}

// Role: 1 Tajniak, 1 Geniusz (od 3 graczy), reszta Detektywi.
function assignRoles(players, rand = Math.random) {
  const order = shuffle(players.map((p) => p.id), rand);
  const roles = {};
  order.forEach((id, i) => {
    roles[id] = i === 0 ? 'tajniak' : i === 1 && players.length >= 3 ? 'geniusz' : 'detektyw';
  });
  return roles;
}

// Każdy prawdziwy fakt dostają 2 osoby. Nikt nie dostaje dwa razy tego samego faktu.
function dealFacts(factCount, playerIds, rand = Math.random) {
  const hands = Object.fromEntries(playerIds.map((id) => [id, []]));
  if (playerIds.length === 0) return hands;
  const copies = Math.min(2, playerIds.length);
  const deck = [];
  for (let c = 0; c < copies; c++) for (const i of shuffle([...Array(factCount).keys()], rand)) deck.push(i);
  let turn = 0;
  const ids = shuffle(playerIds, rand);
  for (const factIdx of deck) {
    let tries = 0;
    while (hands[ids[turn % ids.length]].includes(factIdx) && tries < ids.length) {
      turn++;
      tries++;
    }
    hands[ids[turn % ids.length]].push(factIdx);
    turn++;
  }
  for (const id of ids) hands[id].sort((a, b) => a - b);
  return hands;
}

function startGame({ scenario, players, playersAsSuspects, rand = Math.random }) {
  const slots = assignSlots(scenario, players, playersAsSuspects, rand);
  const rendered = renderCase(scenario, slots);
  const roles = assignRoles(players, rand);
  const hands = dealFacts(rendered.fakty.length, players.map((p) => p.id), rand);
  return { rendered, roles, hands };
}

function minutesElapsed(game, now, minuteMs) {
  return Math.max(0, (now - game.started_at) / minuteMs);
}

function tally(values) {
  const counts = new Map();
  for (const v of values) if (v != null) counts.set(v, (counts.get(v) || 0) + 1);
  let best = null;
  let bestN = 0;
  let tie = false;
  for (const [v, n] of counts) {
    if (n > bestN) { best = v; bestN = n; tie = false; } else if (n === bestN) tie = true;
  }
  return { choice: tie ? null : best, votes: bestN, tie, counts: Object.fromEntries(counts) };
}

function computeResult(game, players) {
  const c = game.case;
  const votes = players.map((p) => p.vote).filter(Boolean);
  const kto = tally(votes.map((v) => v.kto));
  const jak = tally(votes.map((v) => v.jak));
  const dlaczego = tally(votes.map((v) => v.dlaczego));
  const ok = {
    kto: kto.choice === c.rozwiazanie.kto,
    jak: jak.choice === c.rozwiazanie.jak,
    dlaczego: dlaczego.choice === c.rozwiazanie.dlaczego,
  };
  const score = [ok.kto, ok.jak, ok.dlaczego].filter(Boolean).length;
  const nameOfSlot = (slot) => (c.podejrzani.find((p) => p.slot === slot) || {}).name || null;
  return {
    winner: score === 3 ? 'detektywi' : 'tajniak',
    score,
    accused: { kto: kto.choice, ktoName: nameOfSlot(kto.choice), jak: jak.choice, dlaczego: dlaczego.choice, tie: kto.tie || jak.tie || dlaczego.tie },
    correct: ok,
    votesCast: votes.length,
  };
}

// Co widzi konkretny gracz. Tajemnice wychodzą tylko do właściwej osoby.
function viewFor(game, players, me, now, minuteMs) {
  const base = {
    code: game.code,
    status: game.status,
    level: game.level,
    playersAsSuspects: !!game.players_as_suspects,
    durationMinutes: game.duration_min,
    serverNow: now,
    me: { id: me.id, name: me.name, gender: me.gender, isHost: me.id === game.host_id },
    players: players.map((p) => ({ id: p.id, name: p.name, gender: p.gender, isHost: p.id === game.host_id, hasVoted: !!p.vote })),
    game: null,
    result: null,
  };
  if (game.status === 'lobby') return base;

  const c = game.case;
  const el = minutesElapsed(game, now, minuteMs);
  const at = (min) => game.started_at + min * minuteMs;
  const shot = game.shot; // { by, target, hit, at }
  const myRole = me.role;

  const g = {
    caseId: c.id,
    title: c.tytul,
    level: c.poziom,
    briefing: c.teczka,
    startedAt: game.started_at,
    endsAt: at(game.duration_min),
    minuteMs,
    suspects: c.podejrzani.map((p) => ({ slot: p.slot, name: p.name, role: p.rola, isPlayer: !!p.playerId, traits: p.cechy })),
    methods: c.jak,
    motives: c.dlaczego,
    myRole,
    myFacts: (me.facts || []).map((i) => c.fakty[i].text),
    envelopes: ['A', 'B', 'C'].map((k) => {
      const unlockAt = at(ENVELOPE_MINUTES[k]);
      const open = now >= unlockAt;
      return { key: k, unlockAt, text: open ? c.koperty[k].text : null };
    }),
    // Publicznie widać tylko pudło (superpodpowiedź). Trafienie jest ciche.
    shot: {
      missed: !!shot && !shot.hit,
      superHint: shot && !shot.hit ? c.superpodpowiedz : null,
    },
    myVote: me.vote || null,
    votesCast: players.filter((p) => p.vote).length,
    secret: null,
  };

  if (myRole === 'geniusz') {
    g.secret = {
      kind: 'geniusz',
      hints: HINT_MINUTES.map((min, i) => {
        const unlockAt = at(min);
        if (now < unlockAt) return { minute: min, unlockAt, text: null };
        const poisoned = i > 0 && shot && shot.hit && shot.at <= unlockAt;
        return { minute: min, unlockAt, text: poisoned ? c.zatrute[i - 1] : c.podpowiedzi[i] };
      }),
    };
  } else if (myRole === 'tajniak') {
    const sol = c.rozwiazanie;
    g.secret = {
      kind: 'tajniak',
      solution: { kto: sol.ktoName, jak: sol.jak, dlaczego: sol.dlaczego },
      fakeFact: c.falszywyFakt.text,
      arguments: c.argumenty,
      shotAvailableAt: at(SHOT_FROM_MINUTE),
      canShoot: !shot && el >= SHOT_FROM_MINUTE && game.status === 'playing',
      shotTarget: shot ? (players.find((p) => p.id === shot.target) || {}).name || null : null,
      shotHit: shot ? !!shot.hit : null,
    };
  }
  base.game = g;

  if (game.status === 'finished') {
    const r = game.result || computeResult(game, players);
    const nameOf = (role) => (players.find((p) => p.role === role) || {}).name || null;
    base.result = {
      ...r,
      solution: c.rozwiazanie,
      tajniak: nameOf('tajniak'),
      geniusz: nameOf('geniusz'),
      shot: shot ? { target: (players.find((p) => p.id === shot.target) || {}).name || null, hit: !!shot.hit } : null,
    };
  }
  return base;
}

module.exports = {
  LEVELS, ENVELOPE_MINUTES, HINT_MINUTES, SHOT_FROM_MINUTE,
  renderText, roleText, assignSlots, renderCase, assignRoles, dealFacts, startGame,
  computeResult, viewFor, minutesElapsed, shuffle,
};
