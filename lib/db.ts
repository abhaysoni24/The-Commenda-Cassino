import Database from 'better-sqlite3';
import path from 'path';
import { randomUUID } from 'crypto';
import type { MarketType, BetMarket, Bet } from './constants';
import { MIN_STAKE, MAX_STAKE } from './constants';

// Re-export types for convenience
export type { MarketType, BetMarket, Bet };
export { MIN_STAKE, MAX_STAKE };

export interface User {
  id: string;
  email: string;
  name: string;
  image: string | null;
  token_balance: number;
  created_at: string;
}

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(process.cwd(), 'commenda-bets.db');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeDatabase(db);
  }
  return db;
}

function initializeDatabase(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      image TEXT,
      token_balance INTEGER NOT NULL DEFAULT 1000,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bet_markets (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      options TEXT,
      close_time TEXT,
      start_date TEXT NOT NULL DEFAULT (datetime('now')),
      end_date TEXT NOT NULL,
      lock_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      actual_value REAL,
      winning_prediction TEXT,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      market_id TEXT NOT NULL REFERENCES bet_markets(id),
      prediction TEXT NOT NULL,
      stake INTEGER NOT NULL,
      potential_payout INTEGER NOT NULL,
      actual_payout INTEGER,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, market_id)
    );

    CREATE TABLE IF NOT EXISTS seasons (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS hall_of_fame (
      id TEXT PRIMARY KEY,
      season_id TEXT NOT NULL REFERENCES seasons(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      rank INTEGER NOT NULL,
      final_balance INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Migration: add lock_date column if it doesn't exist (for existing DBs)
  try {
    database.exec(`ALTER TABLE bet_markets ADD COLUMN lock_date TEXT NOT NULL DEFAULT ''`);
    // Backfill lock_date to match end_date for existing markets
    database.exec(`UPDATE bet_markets SET lock_date = end_date WHERE lock_date = ''`);
  } catch {
    // Column already exists, ignore
  }

  // Migration: add options and close_time for new market types
  try {
    database.exec(`ALTER TABLE bet_markets ADD COLUMN options TEXT`);
  } catch { /* exists */ }
  try {
    database.exec(`ALTER TABLE bet_markets ADD COLUMN close_time TEXT`);
  } catch { /* exists */ }

  // Migration: create seasons and hall_of_fame tables if they don't exist
  try {
    database.exec(`CREATE TABLE IF NOT EXISTS seasons (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`);
    database.exec(`CREATE TABLE IF NOT EXISTS hall_of_fame (
      id TEXT PRIMARY KEY,
      season_id TEXT NOT NULL REFERENCES seasons(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      rank INTEGER NOT NULL,
      final_balance INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`);
  } catch {
    // Tables already exist, ignore
  }
}

// --- Season functions ---
export interface Season {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface HallOfFameEntry {
  id: string;
  season_id: string;
  user_id: string;
  rank: number;
  final_balance: number;
  created_at: string;
}

export function getCurrentSeason(): Season | null {
  const db = getDb();
  const now = new Date().toISOString();
  const season = db.prepare(
    'SELECT * FROM seasons WHERE start_date <= ? AND end_date >= ? ORDER BY start_date DESC LIMIT 1'
  ).get(now, now) as Season | undefined;
  return season || null;
}

export function getAllSeasons(): Season[] {
  const db = getDb();
  return db.prepare('SELECT * FROM seasons ORDER BY start_date DESC').all() as Season[];
}

export function createSeason(name: string, startDate: string, endDate: string): Season {
  const db = getDb();
  const id = randomUUID();
  db.prepare(
    'INSERT INTO seasons (id, name, start_date, end_date) VALUES (?, ?, ?, ?)'
  ).run(id, name, startDate, endDate);
  return db.prepare('SELECT * FROM seasons WHERE id = ?').get(id) as Season;
}

export function resetSeason(seasonId: string): void {
  const db = getDb();
  const users = getAllUsers();
  const top3 = users.slice(0, 3);

  const transaction = db.transaction(() => {
    // Record top 3 in hall of fame
    for (let i = 0; i < top3.length; i++) {
      const userId = top3[i].id;
      const hofId = randomUUID();
      db.prepare(
        'INSERT INTO hall_of_fame (id, season_id, user_id, rank, final_balance) VALUES (?, ?, ?, ?, ?)'
      ).run(hofId, seasonId, userId, i + 1, top3[i].token_balance);
    }

    // Reset all users to 1000 tokens
    db.prepare('UPDATE users SET token_balance = 1000').run();
  });

  transaction();
}

export function getHallOfFame(seasonId?: string): (HallOfFameEntry & { user_name: string; user_email: string })[] {
  const db = getDb();
  if (seasonId) {
    return db.prepare(
      `SELECT h.*, u.name as user_name, u.email as user_email
       FROM hall_of_fame h
       JOIN users u ON h.user_id = u.id
       WHERE h.season_id = ?
       ORDER BY h.rank ASC`
    ).all(seasonId) as (HallOfFameEntry & { user_name: string; user_email: string })[];
  }
  return db.prepare(
    `SELECT h.*, u.name as user_name, u.email as user_email
     FROM hall_of_fame h
     JOIN users u ON h.user_id = u.id
     ORDER BY h.created_at DESC, h.rank ASC`
  ).all() as (HallOfFameEntry & { user_name: string; user_email: string })[];
}

// --- User functions ---
export function getUserByEmail(email: string): User | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | undefined;
}

export function getUserById(id: string): User | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
}

export function createUser(user: Omit<User, 'created_at' | 'token_balance'>): User {
  const db = getDb();
  db.prepare(
    'INSERT OR IGNORE INTO users (id, email, name, image) VALUES (?, ?, ?, ?)'
  ).run(user.id, user.email, user.name, user.image ?? null);
  return getUserByEmail(user.email)!;
}

export function getAllUsers(): User[] {
  const db = getDb();
  return db.prepare('SELECT * FROM users ORDER BY token_balance DESC').all() as User[];
}

// --- Market functions ---
export function getOpenMarkets(): BetMarket[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM bet_markets WHERE status IN ('open', 'locked') ORDER BY created_at DESC").all() as Record<string, unknown>[];
  return rows.map(parseMarketRow);
}

export function getAllMarkets(): BetMarket[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM bet_markets ORDER BY created_at DESC').all() as Record<string, unknown>[];
  return rows.map(parseMarketRow);
}

export function getMarketsByStatus(status: 'open' | 'locked' | 'resolved'): BetMarket[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM bet_markets WHERE status = ? ORDER BY created_at DESC').all(status) as Record<string, unknown>[];
  return rows.map(parseMarketRow);
}

function parseMarketRow(row: Record<string, unknown>): BetMarket {
  const optionsRaw = row.options;
  let options: string[] | null = null;
  if (typeof optionsRaw === 'string' && optionsRaw) {
    try {
      options = JSON.parse(optionsRaw) as string[];
    } catch {
      options = null;
    }
  }
  return {
    ...row,
    options,
    close_time: (row.close_time as string | null) ?? null,
    target_value: row.target_value != null ? Number(row.target_value) : null,
    actual_value: row.actual_value != null ? Number(row.actual_value) : null,
  } as unknown as BetMarket;
}

export function getMarketById(id: string): BetMarket | undefined {
  const db = getDb();
  const row = db.prepare('SELECT * FROM bet_markets WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return undefined;
  return parseMarketRow(row);
}

export function createMarket(
  market: Omit<BetMarket, 'created_at' | 'status' | 'actual_value' | 'winning_prediction'>
): BetMarket {
  const db = getDb();
  const optionsJson = market.options && market.options.length > 0 ? JSON.stringify(market.options) : null;
  const endDate = market.close_time || market.end_date || new Date().toISOString();
  const lockDate = market.lock_date || endDate;
  db.prepare(
    `INSERT INTO bet_markets (id, type, title, description, options, close_time, start_date, end_date, lock_date, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    market.id,
    market.type,
    market.title,
    market.description,
    optionsJson,
    market.close_time ?? null,
    market.start_date,
    endDate,
    lockDate,
    market.created_by
  );
  return getMarketById(market.id)!;
}

export function lockMarket(marketId: string): void {
  const db = getDb();
  db.prepare(`UPDATE bet_markets SET status = 'locked' WHERE id = ? AND status = 'open'`).run(marketId);
}

// Auto-lock markets where close_time has passed
export function autoLockMarkets(): number {
  const db = getDb();
  const now = new Date().toISOString();
  const result = db.prepare(
    `UPDATE bet_markets SET status = 'locked' 
     WHERE status = 'open' AND close_time IS NOT NULL AND close_time <= ?`
  ).run(now);
  return result.changes;
}

export function resolveMarket(
  marketId: string,
  winningPrediction: string | null,
  actualValue: number | null
): void {
  const db = getDb();
  db.prepare(
    `UPDATE bet_markets SET status = 'resolved', winning_prediction = ?, actual_value = ? WHERE id = ?`
  ).run(winningPrediction ?? null, actualValue ?? null, marketId);
}

// --- Bet functions ---
export function getBetsForMarket(marketId: string): Bet[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM bets WHERE market_id = ?')
    .all(marketId) as Bet[];
}

export function getBetsForUser(userId: string): (Bet & { market_title: string; market_type: string; market_status: string })[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT b.*, m.title as market_title, m.type as market_type, m.status as market_status
       FROM bets b JOIN bet_markets m ON b.market_id = m.id
       WHERE b.user_id = ? ORDER BY b.created_at DESC`
    )
    .all(userId) as (Bet & { market_title: string; market_type: string; market_status: string })[];
}

export function getUserBetForMarket(userId: string, marketId: string): Bet | undefined {
  const db = getDb();
  return db
    .prepare('SELECT * FROM bets WHERE user_id = ? AND market_id = ?')
    .get(userId, marketId) as Bet | undefined;
}

export function placeBetTransaction(
  userId: string,
  marketId: string,
  betId: string,
  prediction: string,
  stake: number
): void {
  const db = getDb();
  const transaction = db.transaction(() => {
    db.prepare('UPDATE users SET token_balance = token_balance - ? WHERE id = ?').run(stake, userId);
    db.prepare(
      `INSERT INTO bets (id, user_id, market_id, prediction, stake, potential_payout)
       VALUES (?, ?, ?, ?, ?, 0)`
    ).run(betId, userId, marketId, prediction, stake);
  });
  transaction();
}

/** Option market: proportional split among users who picked winning option. Idempotent: only pays if status still pending. */
export function resolveOptionMarket(marketId: string, winningOption: string): number {
  const db = getDb();
  const bets = getBetsForMarket(marketId).filter((b) => b.status === 'pending');
  if (bets.length === 0) return 0;

  const totalPool = bets.reduce((sum, b) => sum + b.stake, 0);
  const winningBets = bets.filter((b) => b.prediction === winningOption);
  const winningPool = winningBets.reduce((sum, b) => sum + b.stake, 0);
  let winnersCount = 0;

  const transaction = db.transaction(() => {
    for (const bet of bets) {
      if (bet.prediction === winningOption && winningPool > 0) {
        const share = bet.stake / winningPool;
        const payout = Math.floor(totalPool * share);
        const finalPayout = Math.max(payout, bet.stake);
        db.prepare(`UPDATE bets SET status = 'won', actual_payout = ? WHERE id = ?`).run(finalPayout, bet.id);
        db.prepare('UPDATE users SET token_balance = token_balance + ? WHERE id = ?').run(finalPayout, bet.user_id);
        winnersCount++;
      } else {
        db.prepare(`UPDATE bets SET status = 'lost', actual_payout = 0 WHERE id = ?`).run(bet.id);
      }
    }
  });
  transaction();
  return winnersCount;
}

/** Closest value market: winner(s) with smallest |prediction - actual| split pot evenly. Idempotent. */
export function resolveClosestValueMarket(marketId: string, actualValue: number): number {
  const db = getDb();
  const bets = getBetsForMarket(marketId).filter((b) => b.status === 'pending');
  if (bets.length === 0) return 0;

  const totalPool = bets.reduce((sum, b) => sum + b.stake, 0);
  const withDiff = bets.map((b) => ({ bet: b, diff: Math.abs(Number(b.prediction) - actualValue) }));
  const minDiff = Math.min(...withDiff.map((x) => x.diff));
  const winners = withDiff.filter((x) => x.diff === minDiff);
  const payoutEach = winners.length > 0 ? Math.floor(totalPool / winners.length) : 0;
  let winnersCount = 0;

  const transaction = db.transaction(() => {
    for (const w of withDiff) {
      if (w.diff === minDiff) {
        db.prepare(`UPDATE bets SET status = 'won', actual_payout = ? WHERE id = ?`).run(payoutEach, w.bet.id);
        db.prepare('UPDATE users SET token_balance = token_balance + ? WHERE id = ?').run(payoutEach, w.bet.user_id);
        winnersCount++;
      } else {
        db.prepare(`UPDATE bets SET status = 'lost', actual_payout = 0 WHERE id = ?`).run(w.bet.id);
      }
    }
  });
  transaction();
  return winnersCount;
}

/** Resolve and distribute payouts. Option: pass winning_option. Closest: pass actual_value. Idempotent. */
export function resolveMarketBets(
  marketId: string,
  marketType: MarketType,
  winningOption: string | null,
  actualValue: number | null
): number {
  const bets = getBetsForMarket(marketId);
  if (bets.length === 0) return 0;
  const pending = bets.filter((b) => b.status === 'pending');
  if (pending.length === 0) return 0; // already resolved

  if (marketType === 'option' && winningOption != null) {
    return resolveOptionMarket(marketId, winningOption);
  }
  if (marketType === 'closest_value' && actualValue != null) {
    return resolveClosestValueMarket(marketId, actualValue);
  }
  return 0;
}

export function getMarketBetStats(marketId: string): {
  betCount: number;
  totalStaked: number;
  breakdown: Record<string, { count: number; staked: number }>;
} {
  const db = getDb();
  const bets = getBetsForMarket(marketId);
  const breakdown: Record<string, { count: number; staked: number }> = {};

  for (const bet of bets) {
    if (!breakdown[bet.prediction]) {
      breakdown[bet.prediction] = { count: 0, staked: 0 };
    }
    breakdown[bet.prediction].count++;
    breakdown[bet.prediction].staked += bet.stake;
  }

  return {
    betCount: bets.length,
    totalStaked: bets.reduce((sum, b) => sum + b.stake, 0),
    breakdown,
  };
}

// --- Leaderboard helpers ---
export function getUserWeeklyPnL(userId: string): number {
  const db = getDb();
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const bets = db.prepare(
    `SELECT * FROM bets WHERE user_id = ? AND created_at >= ? AND status != 'pending'`
  ).all(userId, oneWeekAgo) as Bet[];

  let pnl = 0;
  for (const bet of bets) {
    if (bet.status === 'won') {
      pnl += (bet.actual_payout ?? 0) - bet.stake;
    } else if (bet.status === 'lost') {
      pnl -= bet.stake;
    }
  }
  return pnl;
}

export function getUserStats(userId: string): {
  totalBets: number;
  wonBets: number;
  lostBets: number;
  winRate: number;
  biggestWin: number;
  totalWinnings: number;
  totalStaked: number;
  netPnL: number;
} {
  const bets = getBetsForUser(userId);
  const settled = bets.filter((b) => b.status !== 'pending');
  const won = settled.filter((b) => b.status === 'won');
  const lost = settled.filter((b) => b.status === 'lost');

  const totalStaked = bets.reduce((sum, b) => sum + b.stake, 0);
  const totalWinnings = won.reduce((sum, b) => sum + (b.actual_payout ?? 0), 0);
  const totalLost = lost.reduce((sum, b) => sum + b.stake, 0);
  const biggestWin = won.reduce((max, b) => Math.max(max, (b.actual_payout ?? 0) - b.stake), 0);
  const netPnL = totalWinnings - totalStaked + bets.filter(b => b.status === 'pending').reduce((s, b) => s + b.stake, 0);

  return {
    totalBets: bets.length,
    wonBets: won.length,
    lostBets: lost.length,
    winRate: settled.length > 0 ? Math.round((won.length / settled.length) * 100) : 0,
    biggestWin,
    totalWinnings,
    totalStaked,
    netPnL: totalWinnings - totalLost,
  };
}
