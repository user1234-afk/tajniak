'use strict';
// Baza danych SQLite (wbudowana w Node 22.5+, bez instalowania paczek).

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS games (
      code TEXT PRIMARY KEY,
      host_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'lobby',
      level TEXT NOT NULL DEFAULT 'średnia',
      players_as_suspects INTEGER NOT NULL DEFAULT 1,
      duration_min INTEGER NOT NULL DEFAULT 20,
      case_json TEXT,
      started_at INTEGER,
      shot_json TEXT,
      result_json TEXT,
      round INTEGER NOT NULL DEFAULT 0,
      played_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY,
      game_code TEXT NOT NULL REFERENCES games(code) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      gender TEXT NOT NULL,
      role TEXT,
      facts_json TEXT,
      vote_json TEXT,
      joined_at INTEGER NOT NULL,
      last_seen INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS players_game ON players(game_code);
  `);

  const q = {
    insertGame: db.prepare(`INSERT INTO games (code, host_id, created_at, updated_at) VALUES (?, ?, ?, ?)`),
    getGame: db.prepare(`SELECT * FROM games WHERE code = ?`),
    insertPlayer: db.prepare(`INSERT INTO players (id, game_code, token, name, gender, joined_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)`),
    playersOf: db.prepare(`SELECT * FROM players WHERE game_code = ? ORDER BY joined_at, id`),
    playerByToken: db.prepare(`SELECT * FROM players WHERE token = ?`),
    touch: db.prepare(`UPDATE players SET last_seen = ? WHERE id = ?`),
    settings: db.prepare(`UPDATE games SET level = ?, players_as_suspects = ?, duration_min = ?, updated_at = ? WHERE code = ?`),
    start: db.prepare(`UPDATE games SET status = 'playing', case_json = ?, started_at = ?, shot_json = NULL, result_json = NULL, round = round + 1, played_json = ?, updated_at = ? WHERE code = ?`),
    setPlayerRound: db.prepare(`UPDATE players SET role = ?, facts_json = ?, vote_json = NULL WHERE id = ?`),
    shot: db.prepare(`UPDATE games SET shot_json = ?, updated_at = ? WHERE code = ? AND shot_json IS NULL`),
    vote: db.prepare(`UPDATE players SET vote_json = ? WHERE id = ?`),
    finish: db.prepare(`UPDATE games SET status = 'finished', result_json = ?, updated_at = ? WHERE code = ? AND status = 'playing'`),
    toLobby: db.prepare(`UPDATE games SET status = 'lobby', case_json = NULL, started_at = NULL, shot_json = NULL, result_json = NULL, updated_at = ? WHERE code = ?`),
    resetPlayers: db.prepare(`UPDATE players SET role = NULL, facts_json = NULL, vote_json = NULL WHERE game_code = ?`),
    removePlayer: db.prepare(`DELETE FROM players WHERE id = ?`),
    setHost: db.prepare(`UPDATE games SET host_id = ?, updated_at = ? WHERE code = ?`),
    deleteOld: db.prepare(`DELETE FROM games WHERE updated_at < ?`),
    countGames: db.prepare(`SELECT COUNT(*) AS n FROM games`),
  };

  const parse = (s, d = null) => (s == null ? d : JSON.parse(s));
  const game = (row) =>
    row && {
      ...row,
      case: parse(row.case_json),
      shot: parse(row.shot_json),
      result: parse(row.result_json),
      played: parse(row.played_json, []),
    };
  const player = (row) => row && { ...row, facts: parse(row.facts_json, []), vote: parse(row.vote_json) };

  return {
    db,
    tx(fn) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const r = fn();
        db.exec('COMMIT');
        return r;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    createGame: (code, hostId, now) => q.insertGame.run(code, hostId, now, now),
    getGame: (code) => game(q.getGame.get(code)),
    addPlayer: (p) => q.insertPlayer.run(p.id, p.gameCode, p.token, p.name, p.gender, p.now, p.now),
    players: (code) => q.playersOf.all(code).map(player),
    playerByToken: (token) => player(q.playerByToken.get(token)),
    touch: (id, now) => q.touch.run(now, id),
    saveSettings: (code, level, pas, dur, now) => q.settings.run(level, pas ? 1 : 0, dur, now, code),
    start: (code, caseObj, startedAt, played, now) => q.start.run(JSON.stringify(caseObj), startedAt, JSON.stringify(played), now, code),
    setPlayerRound: (id, role, facts) => q.setPlayerRound.run(role, JSON.stringify(facts), id),
    takeShot: (code, shot, now) => q.shot.run(JSON.stringify(shot), now, code).changes === 1,
    vote: (id, v) => q.vote.run(JSON.stringify(v), id),
    finish: (code, result, now) => q.finish.run(JSON.stringify(result), now, code).changes === 1,
    toLobby: (code, now) => { q.toLobby.run(now, code); q.resetPlayers.run(code); },
    removePlayer: (id) => q.removePlayer.run(id),
    setHost: (code, id, now) => q.setHost.run(id, now, code),
    deleteOlderThan: (ts) => q.deleteOld.run(ts).changes,
    countGames: () => q.countGames.get().n,
  };
}

module.exports = { openDb };
