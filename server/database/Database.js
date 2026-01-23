import { World } from '../engine/World.js';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Simple JSON-based database for persisting world state
 * (Replaces SQLite dependency for simplicity)
 */
export class GameDatabase {
  constructor(dbPath = './data/world.json') {
    this.dbPath = dbPath;
    this.historyPath = './data/history.json';
  }

  /**
   * Initialize database
   */
  async init() {
    // Ensure data directory exists
    const dir = path.dirname(this.dbPath);
    await fs.mkdir(dir, { recursive: true });

    console.log('Database initialized (JSON)');
  }

  /**
   * Save world state
   */
  saveWorld(world) {
    try {
      const data = world.serialize();
      const worldData = {
        data,
        updated_at: Date.now()
      };

      fs.writeFile(this.dbPath, JSON.stringify(worldData, null, 2), 'utf8')
        .catch(err => console.error('Error saving world:', err));

      return true;
    } catch (error) {
      console.error('Error serializing world:', error);
      return false;
    }
  }

  /**
   * Load world state
   */
  loadWorld() {
    try {
      const content = require('fs').readFileSync(this.dbPath, 'utf8');
      const worldData = JSON.parse(content);
      return World.deserialize(worldData.data);
    } catch (error) {
      // File doesn't exist or is invalid
      return null;
    }
  }

  /**
   * Log an event
   */
  logEvent(eventType, eventData, worldTime) {
    const event = {
      event_type: eventType,
      event_data: eventData,
      world_time: worldTime,
      created_at: Date.now()
    };

    // Append to history file (async, non-blocking)
    fs.readFile(this.historyPath, 'utf8')
      .then(content => {
        const history = JSON.parse(content);
        history.events.push(event);
        return fs.writeFile(this.historyPath, JSON.stringify(history, null, 2), 'utf8');
      })
      .catch(() => {
        // File doesn't exist, create it
        const history = { events: [event] };
        return fs.writeFile(this.historyPath, JSON.stringify(history, null, 2), 'utf8');
      })
      .catch(err => console.error('Error logging event:', err));
  }

  /**
   * Get event history
   */
  async getHistory(limit = 100) {
    try {
      const content = await fs.readFile(this.historyPath, 'utf8');
      const history = JSON.parse(content);
      return history.events.slice(-limit);
    } catch (error) {
      return [];
    }
  }

  /**
   * Close database (no-op for JSON)
   */
  close() {
    console.log('Database closed');
  }
}
