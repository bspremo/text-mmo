import Database from 'better-sqlite3';
import { World } from '../engine/World.js';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Database layer for persisting world state
 */
export class GameDatabase {
  constructor(dbPath = './data/world.db') {
    this.dbPath = dbPath;
    this.db = null;
  }

  /**
   * Initialize database
   */
  async init() {
    // Ensure data directory exists
    const dir = path.dirname(this.dbPath);
    await fs.mkdir(dir, { recursive: true });

    // Open database
    this.db = new Database(this.dbPath);

    // Create tables
    this.createTables();

    console.log('Database initialized');
  }

  /**
   * Create database tables
   */
  createTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS world_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS world_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        event_data TEXT NOT NULL,
        world_time INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS player_data (
        player_id TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        last_login INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_history_time ON world_history(world_time);
      CREATE INDEX IF NOT EXISTS idx_player_login ON player_data(last_login);
    `);
  }

  /**
   * Save world state
   */
  saveWorld(world) {
    const data = JSON.stringify(world.serialize());
    const now = Date.now();

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO world_state (id, data, created_at, updated_at)
      VALUES (1, ?, COALESCE((SELECT created_at FROM world_state WHERE id = 1), ?), ?)
    `);

    stmt.run(data, now, now);

    console.log('World state saved');
  }

  /**
   * Load world state
   */
  loadWorld() {
    const stmt = this.db.prepare('SELECT data FROM world_state WHERE id = 1');
    const row = stmt.get();

    if (!row) {
      console.log('No saved world state found');
      return null;
    }

    const data = JSON.parse(row.data);
    const world = World.deserialize(data);

    console.log('World state loaded');
    return world;
  }

  /**
   * Log world event
   */
  logEvent(eventType, eventData, worldTime) {
    const stmt = this.db.prepare(`
      INSERT INTO world_history (event_type, event_data, world_time, created_at)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(eventType, JSON.stringify(eventData), worldTime, Date.now());
  }

  /**
   * Get world history
   */
  getHistory(limit = 100, offset = 0) {
    const stmt = this.db.prepare(`
      SELECT * FROM world_history
      ORDER BY world_time DESC, id DESC
      LIMIT ? OFFSET ?
    `);

    const rows = stmt.all(limit, offset);
    return rows.map(row => ({
      id: row.id,
      eventType: row.event_type,
      eventData: JSON.parse(row.event_data),
      worldTime: row.world_time,
      createdAt: row.created_at
    }));
  }

  /**
   * Save player data (for persistent players)
   */
  savePlayer(player) {
    const data = JSON.stringify(player.serialize());
    const now = Date.now();

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO player_data (player_id, data, last_login, created_at)
      VALUES (?, ?, ?, COALESCE((SELECT created_at FROM player_data WHERE player_id = ?), ?))
    `);

    stmt.run(player.id, data, now, player.id, now);
  }

  /**
   * Load player data
   */
  loadPlayer(playerId) {
    const stmt = this.db.prepare('SELECT data FROM player_data WHERE player_id = ?');
    const row = stmt.get(playerId);

    if (!row) {
      return null;
    }

    return JSON.parse(row.data);
  }

  /**
   * Get all saved players
   */
  getAllPlayers() {
    const stmt = this.db.prepare('SELECT data FROM player_data ORDER BY last_login DESC');
    const rows = stmt.all();

    return rows.map(row => JSON.parse(row.data));
  }

  /**
   * Delete player data
   */
  deletePlayer(playerId) {
    const stmt = this.db.prepare('DELETE FROM player_data WHERE player_id = ?');
    stmt.run(playerId);
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      console.log('Database closed');
    }
  }

  /**
   * Create a backup of the database
   */
  async backup(backupPath) {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    // Ensure backup directory exists
    const dir = path.dirname(backupPath);
    await fs.mkdir(dir, { recursive: true });

    // Copy database file
    await this.db.backup(backupPath);

    console.log(`Database backed up to ${backupPath}`);
  }

  /**
   * Get database statistics
   */
  getStats() {
    const worldState = this.db.prepare('SELECT COUNT(*) as count FROM world_state').get();
    const historyCount = this.db.prepare('SELECT COUNT(*) as count FROM world_history').get();
    const playerCount = this.db.prepare('SELECT COUNT(*) as count FROM player_data').get();

    return {
      hasWorldState: worldState.count > 0,
      historyEntries: historyCount.count,
      savedPlayers: playerCount.count
    };
  }
}
