import { WebSocketServer } from 'ws';
import { Player } from '../engine/Entity.js';
import { PlayerDatabase } from '../database/PlayerDatabase.js';

/**
 * WebSocket server for handling multiplayer connections
 */
export class GameServer {
  constructor(world, actionHandler, port = 8080) {
    this.world = world;
    this.actionHandler = actionHandler;
    this.port = port;
    this.wss = null;
    this.connections = new Map(); // WebSocket -> Player ID mapping
    this.playerDB = new PlayerDatabase();
  }

  /**
   * Start the server
   */
  async start() {
    // Initialize player database
    await this.playerDB.init();

    this.wss = new WebSocketServer({ port: this.port });

    this.wss.on('connection', (ws) => {
      console.log('New connection');
      this.handleConnection(ws);
    });

    this.wss.on('error', (error) => {
      console.error('WebSocket server error:', error);
    });

    console.log(`Game server listening on port ${this.port}`);
  }

  /**
   * Stop the server
   */
  stop() {
    if (this.wss) {
      this.wss.close();
      console.log('Game server stopped');
    }
  }

  /**
   * Handle a new connection
   */
  handleConnection(ws) {
    let playerId = null;

    // Send welcome message
    this.sendToClient(ws, {
      type: 'welcome',
      message: 'Welcome to the MMO! Please enter your name:'
    });

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await this.handleMessage(ws, playerId, message);

        // Update playerId after handling (in case it was set during login)
        if (!playerId && this.connections.has(ws)) {
          playerId = this.connections.get(ws);
        }
      } catch (error) {
        console.error('Error handling message:', error);
        this.sendToClient(ws, {
          type: 'error',
          message: 'An error occurred processing your message.'
        });
      }
    });

    ws.on('close', () => {
      if (playerId) {
        this.handleDisconnect(playerId);
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  /**
   * Handle incoming messages
   */
  async handleMessage(ws, playerId, message) {
    const { type, data } = message;

    switch (type) {
      case 'login':
        await this.handleLogin(ws, data);
        break;

      case 'command':
        if (!playerId) {
          this.sendToClient(ws, {
            type: 'error',
            message: 'You must login first.'
          });
          return;
        }
        await this.handleCommand(playerId, data);
        break;

      default:
        this.sendToClient(ws, {
          type: 'error',
          message: `Unknown message type: ${type}`
        });
    }
  }

  /**
   * Handle player login
   */
  async handleLogin(ws, data) {
    const { name } = data;

    if (!name || name.trim().length === 0) {
      this.sendToClient(ws, {
        type: 'error',
        message: 'Please provide a valid name.'
      });
      return;
    }

    const playerName = name.trim();
    let player;
    let isReturning = false;

    // Try to load existing player
    const existingPlayer = await this.playerDB.loadPlayer(playerName);

    if (existingPlayer) {
      // Returning player - restore their data
      player = existingPlayer;
      isReturning = true;

      // Remove player's inventory items from any locations
      // (in case they were dropped or world state diverged)
      player.inventory.forEach(itemId => {
        const item = this.world.getEntity(itemId);
        if (item && item.locationId) {
          const location = this.world.getLocation(item.locationId);
          if (location) {
            location.removeEntity(itemId);
          }
          // Mark item as being carried (no location)
          item.locationId = null;
        }
      });

      console.log(`Returning player: ${player.name} (${player.id}) with ${player.inventory.length} items`);
    } else {
      // New player
      player = new Player({
        name: playerName,
        locationId: this.world.startLocationId
      });

      console.log(`New player created: ${player.name} (${player.id})`);
    }

    // Add to world
    this.world.addPlayer(player);

    // Map connection to player
    this.connections.set(ws, player.id);

    // Send login success
    this.sendToClient(ws, {
      type: 'login_success',
      data: {
        playerId: player.id,
        playerName: player.name,
        isReturning
      }
    });

    // Send welcome message
    if (isReturning) {
      this.sendToClient(ws, {
        type: 'output',
        message: `\nWelcome back, ${player.name}! Your journey continues...\n`
      });
    } else {
      this.sendToClient(ws, {
        type: 'output',
        message: `\nWelcome to The Forgotten Realm, ${player.name}!\nType 'help' for available commands.\n`
      });
    }

    // Send initial look at location
    const result = await this.actionHandler.executeCommand(player.id, 'look');
    this.sendToClient(ws, {
      type: 'output',
      message: result.message
    });

    // Broadcast arrival to others in location
    this.broadcastToLocation(player.locationId, {
      type: 'output',
      message: `${player.name} has entered the world.`
    }, player.id);

    console.log(`Player ${player.name} (${player.id}) logged in${isReturning ? ' (returning)' : ' (new)'}`);
  }

  /**
   * Handle player command
   */
  async handleCommand(playerId, data) {
    const { command } = data;
    const player = this.world.getPlayer(playerId);

    if (!player) {
      return;
    }

    // Store old location for broadcast
    const oldLocationId = player.locationId;

    // Execute command
    const result = await this.actionHandler.executeCommand(playerId, command);

    // Send result to player
    const ws = this.getPlayerWebSocket(playerId);
    if (ws) {
      this.sendToClient(ws, {
        type: 'output',
        message: result.message
      });

      // If command was successful and moved the player, show new location
      if (result.success && player.locationId !== oldLocationId) {
        const lookResult = await this.actionHandler.executeCommand(playerId, 'look');
        this.sendToClient(ws, {
          type: 'output',
          message: lookResult.message
        });
      }
    }

    // Broadcast to other players if needed
    if (result.data.broadcast) {
      this.broadcastToLocation(oldLocationId, {
        type: 'output',
        message: result.data.broadcast
      }, playerId);
    }

    // Broadcast to new location if player moved
    if (result.data.newLocationBroadcast) {
      this.broadcastToLocation(result.data.newLocationBroadcast.location, {
        type: 'output',
        message: result.data.newLocationBroadcast.message
      }, playerId);
    }
  }

  /**
   * Handle player disconnect
   */
  async handleDisconnect(playerId) {
    const player = this.world.getPlayer(playerId);

    if (player) {
      // Save player data (inventory, location, etc. all persist)
      await this.playerDB.savePlayer(player);
      console.log(`Saved player data: ${player.name} (${player.inventory.length} items in inventory)`);

      // Broadcast departure
      this.broadcastToLocation(player.locationId, {
        type: 'output',
        message: `${player.name} has left the world.`
      }, playerId);

      // Remove player from active world (but data is saved)
      this.world.removePlayer(playerId);

      console.log(`Player ${player.name} (${playerId}) disconnected`);
    }

    // Remove connection mapping
    for (const [ws, pid] of this.connections.entries()) {
      if (pid === playerId) {
        this.connections.delete(ws);
        break;
      }
    }
  }

  /**
   * Send message to a specific client
   */
  sendToClient(ws, message) {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  /**
   * Get WebSocket for a player
   */
  getPlayerWebSocket(playerId) {
    for (const [ws, pid] of this.connections.entries()) {
      if (pid === playerId) {
        return ws;
      }
    }
    return null;
  }

  /**
   * Broadcast message to all players in a location
   */
  broadcastToLocation(locationId, message, excludePlayerId = null) {
    const players = this.world.getPlayersInLocation(locationId);

    players.forEach(player => {
      if (player.id !== excludePlayerId) {
        const ws = this.getPlayerWebSocket(player.id);
        if (ws) {
          this.sendToClient(ws, message);
        }
      }
    });
  }

  /**
   * Broadcast message to all connected players
   */
  broadcastToAll(message, excludePlayerId = null) {
    this.connections.forEach((playerId, ws) => {
      if (playerId !== excludePlayerId) {
        this.sendToClient(ws, message);
      }
    });
  }
}
