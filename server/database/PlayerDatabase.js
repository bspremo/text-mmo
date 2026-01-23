import { Player } from '../engine/Entity.js';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Player persistence layer
 * Stores player data separately from world state
 */
export class PlayerDatabase {
  constructor(dataDir = './data/players') {
    this.dataDir = dataDir;
  }

  /**
   * Initialize player database
   */
  async init() {
    await fs.mkdir(this.dataDir, { recursive: true });
    console.log('Player database initialized');
  }

  /**
   * Get player file path
   */
  getPlayerPath(playerName) {
    // Sanitize name for filesystem
    const safeName = playerName.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    return path.join(this.dataDir, `${safeName}.json`);
  }

  /**
   * Save player data
   */
  async savePlayer(player) {
    try {
      const filePath = this.getPlayerPath(player.name);
      const playerData = {
        ...player.serialize(),
        savedAt: Date.now()
      };

      await fs.writeFile(filePath, JSON.stringify(playerData, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error(`Error saving player ${player.name}:`, error);
      return false;
    }
  }

  /**
   * Load player data by name
   */
  async loadPlayer(playerName) {
    try {
      const filePath = this.getPlayerPath(playerName);
      const content = await fs.readFile(filePath, 'utf8');
      const playerData = JSON.parse(content);

      // Reconstruct player from saved data
      const player = Player.deserialize(playerData);
      return player;
    } catch (error) {
      // Player doesn't exist or file is corrupt
      return null;
    }
  }

  /**
   * Check if player exists
   */
  async playerExists(playerName) {
    try {
      const filePath = this.getPlayerPath(playerName);
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Delete player data
   */
  async deletePlayer(playerName) {
    try {
      const filePath = this.getPlayerPath(playerName);
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      console.error(`Error deleting player ${playerName}:`, error);
      return false;
    }
  }

  /**
   * List all players
   */
  async listPlayers() {
    try {
      const files = await fs.readdir(this.dataDir);
      return files
        .filter(f => f.endsWith('.json'))
        .map(f => f.replace('.json', '').replace(/_/g, ' '));
    } catch {
      return [];
    }
  }

  /**
   * Get player stats (for admin/debugging)
   */
  async getPlayerStats() {
    const players = await this.listPlayers();
    const stats = [];

    for (const playerName of players) {
      try {
        const player = await this.loadPlayer(playerName);
        if (player) {
          stats.push({
            name: player.name,
            location: player.locationId,
            inventorySize: player.inventory.length,
            createdAt: player.createdAt,
            updatedAt: player.updatedAt
          });
        }
      } catch (error) {
        // Skip corrupted player files
      }
    }

    return stats;
  }
}
