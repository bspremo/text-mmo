import { World } from '../engine/World.js';
import { ActionHandler } from '../engine/Action.js';
import { Player } from '../engine/Entity.js';

/**
 * Statistics collector for simulation runs
 */
export class SimulationStats {
  constructor() {
    this.startTime = Date.now();
    this.endTime = null;
    this.tickCount = 0;
    this.totalActions = 0;
    this.successfulActions = 0;
    this.failedActions = 0;
    this.actionsByType = new Map();
    this.playerPaths = new Map(); // Track where players went
    this.itemInteractions = new Map();
    this.evolutionEvents = [];
    this.errors = [];
  }

  recordAction(playerId, action, success) {
    this.totalActions++;
    if (success) {
      this.successfulActions++;
    } else {
      this.failedActions++;
    }

    // Track action types
    const count = this.actionsByType.get(action) || 0;
    this.actionsByType.set(action, count + 1);
  }

  recordPlayerLocation(playerId, locationId) {
    if (!this.playerPaths.has(playerId)) {
      this.playerPaths.set(playerId, []);
    }
    this.playerPaths.get(playerId).push({
      tick: this.tickCount,
      locationId
    });
  }

  recordItemInteraction(playerId, itemId, action) {
    const key = `${playerId}:${itemId}`;
    if (!this.itemInteractions.has(key)) {
      this.itemInteractions.set(key, []);
    }
    this.itemInteractions.get(key).push({
      tick: this.tickCount,
      action
    });
  }

  recordEvolutionEvent(eventType, details) {
    this.evolutionEvents.push({
      tick: this.tickCount,
      eventType,
      details,
      timestamp: Date.now()
    });
  }

  recordError(error, context) {
    this.errors.push({
      tick: this.tickCount,
      error: error.message || error,
      stack: error.stack,
      context,
      timestamp: Date.now()
    });
  }

  finalize() {
    this.endTime = Date.now();
  }

  getDuration() {
    return (this.endTime || Date.now()) - this.startTime;
  }

  getSuccessRate() {
    return this.totalActions > 0
      ? (this.successfulActions / this.totalActions) * 100
      : 0;
  }

  getSummary() {
    return {
      duration: this.getDuration(),
      ticks: this.tickCount,
      totalActions: this.totalActions,
      successfulActions: this.successfulActions,
      failedActions: this.failedActions,
      successRate: this.getSuccessRate().toFixed(2) + '%',
      uniqueActionTypes: this.actionsByType.size,
      playerCount: this.playerPaths.size,
      evolutionEventCount: this.evolutionEvents.length,
      errorCount: this.errors.length
    };
  }

  toJSON() {
    return {
      summary: this.getSummary(),
      actionsByType: Array.from(this.actionsByType.entries()),
      playerPaths: Array.from(this.playerPaths.entries()),
      itemInteractions: Array.from(this.itemInteractions.entries()),
      evolutionEvents: this.evolutionEvents,
      errors: this.errors
    };
  }
}

/**
 * Simulated player behavior
 */
export class SimulatedPlayer {
  constructor(id, name, behavior = 'explorer') {
    this.id = id;
    this.name = name;
    this.behavior = behavior;
    this.actionQueue = [];
    this.memory = {
      visitedLocations: new Set(),
      seenItems: new Set(),
      lastAction: null
    };
  }

  /**
   * Generate next action based on behavior type and world state
   */
  generateNextAction(world, actionHandler) {
    // Use queued actions first
    if (this.actionQueue.length > 0) {
      return this.actionQueue.shift();
    }

    const player = world.getPlayer(this.id);
    if (!player) return null;

    const location = world.getLocation(player.locationId);
    if (!location) return null;

    switch (this.behavior) {
      case 'explorer':
        return this.generateExplorerAction(player, location, world);
      case 'collector':
        return this.generateCollectorAction(player, location, world);
      case 'social':
        return this.generateSocialAction(player, location, world);
      case 'random':
        return this.generateRandomAction(player, location, world);
      default:
        return this.generateExplorerAction(player, location, world);
    }
  }

  generateExplorerAction(player, location, world) {
    // Look around periodically
    if (Math.random() < 0.2) {
      return 'look';
    }

    // Prefer unvisited locations
    const exits = Object.keys(location.exits);
    if (exits.length > 0) {
      const unvisitedExits = exits.filter(dir => {
        const targetId = location.exits[dir];
        return !this.memory.visitedLocations.has(targetId);
      });

      if (unvisitedExits.length > 0) {
        const direction = unvisitedExits[Math.floor(Math.random() * unvisitedExits.length)];
        this.memory.visitedLocations.add(location.exits[direction]);
        return direction;
      }

      // All exits visited, pick random
      return exits[Math.floor(Math.random() * exits.length)];
    }

    return 'look';
  }

  generateCollectorAction(player, location, world) {
    // Check for items to collect
    const items = world.getEntitiesInLocation(player.locationId, 'item');
    const portableItems = items.filter(item => item.isPortable);

    // Take items if available
    if (portableItems.length > 0 && Math.random() < 0.7) {
      const item = portableItems[Math.floor(Math.random() * portableItems.length)];
      this.memory.seenItems.add(item.id);
      return `take ${item.name}`;
    }

    // Check inventory occasionally
    if (Math.random() < 0.1) {
      return 'inventory';
    }

    // Otherwise explore
    const exits = Object.keys(location.exits);
    if (exits.length > 0) {
      return exits[Math.floor(Math.random() * exits.length)];
    }

    return 'look';
  }

  generateSocialAction(player, location, world) {
    const otherPlayers = world.getPlayersInLocation(player.locationId)
      .filter(p => p.id !== player.id);

    // Say something if other players are present
    if (otherPlayers.length > 0 && Math.random() < 0.3) {
      const greetings = [
        'Hello everyone!',
        'How are you all doing?',
        'Nice to see you here!',
        'Anyone up for adventure?'
      ];
      return `say ${greetings[Math.floor(Math.random() * greetings.length)]}`;
    }

    // Emote occasionally
    if (Math.random() < 0.15) {
      const emotes = [
        'looks around curiously',
        'stretches',
        'checks their equipment',
        'smiles'
      ];
      return `emote ${emotes[Math.floor(Math.random() * emotes.length)]}`;
    }

    // Otherwise move around
    const exits = Object.keys(location.exits);
    if (exits.length > 0) {
      return exits[Math.floor(Math.random() * exits.length)];
    }

    return 'look';
  }

  generateRandomAction(player, location, world) {
    const actions = ['look', 'inventory', 'who'];

    // Add movement options
    const exits = Object.keys(location.exits);
    actions.push(...exits);

    // Add item actions
    const items = world.getEntitiesInLocation(player.locationId, 'item');
    if (items.length > 0) {
      const item = items[Math.floor(Math.random() * items.length)];
      actions.push(`examine ${item.name}`);
      if (item.isPortable) {
        actions.push(`take ${item.name}`);
      }
    }

    return actions[Math.floor(Math.random() * actions.length)];
  }

  queueActions(actions) {
    this.actionQueue.push(...actions);
  }
}

/**
 * Simulation harness for testing world evolution and player interactions
 */
export class SimulationHarness {
  constructor(narrative) {
    this.narrative = narrative;
    this.world = null;
    this.actionHandler = null;
    this.evolutionRules = [];
    this.simulatedPlayers = new Map();
    this.stats = null;
    this.tickCallbacks = [];
    this.verbose = false;
  }

  /**
   * Initialize the simulation
   */
  initialize() {
    // Build world from narrative
    this.world = this.narrative.buildWorld();
    this.actionHandler = new ActionHandler(this.world);

    // Register custom commands
    if (this.narrative.registerCustomCommands) {
      this.narrative.registerCustomCommands(this.actionHandler);
    }

    // Load evolution rules
    this.evolutionRules = this.narrative.getEvolutionRules() || [];

    // Initialize stats
    this.stats = new SimulationStats();

    if (this.verbose) {
      console.log(`Simulation initialized: ${this.world.metadata.name}`);
      console.log(`Locations: ${this.world.locations.size}`);
      console.log(`Evolution rules: ${this.evolutionRules.length}`);
    }
  }

  /**
   * Add a simulated player
   */
  addSimulatedPlayer(id, name, behavior = 'explorer', startLocation = null) {
    const simPlayer = new SimulatedPlayer(id, name, behavior);
    this.simulatedPlayers.set(id, simPlayer);

    // Create actual player entity
    const player = new Player({
      id,
      name,
      locationId: startLocation || this.world.startLocationId
    });

    this.world.addPlayer(player);
    this.stats.recordPlayerLocation(id, player.locationId);

    if (this.verbose) {
      console.log(`Added simulated player: ${name} (${behavior})`);
    }

    return simPlayer;
  }

  /**
   * Add a callback to run each tick
   */
  onTick(callback) {
    this.tickCallbacks.push(callback);
  }

  /**
   * Run a single tick of simulation
   */
  async runTick() {
    this.stats.tickCount++;

    try {
      // Execute evolution rules
      for (const rule of this.evolutionRules) {
        try {
          const context = {
            time: this.world.worldTime,
            timestamp: Date.now()
          };

          if (rule.shouldTrigger(this.world, context)) {
            rule.execute(this.world, context);
            this.stats.recordEvolutionEvent(rule.name, { triggered: true, tick: this.stats.tickCount });
            if (this.verbose) {
              console.log(`[Tick ${this.stats.tickCount}] Evolution: ${rule.name}`);
            }
          }
        } catch (error) {
          this.stats.recordError(error, `Evolution rule: ${rule.name}`);
          if (this.verbose) {
            console.error(`Error in evolution rule ${rule.name}:`, error);
          }
        }
      }

      // Process each simulated player
      for (const [playerId, simPlayer] of this.simulatedPlayers) {
        try {
          const action = simPlayer.generateNextAction(this.world, this.actionHandler);

          if (action) {
            const result = await this.actionHandler.executeCommand(playerId, action);

            this.stats.recordAction(playerId, action, result.success);

            const player = this.world.getPlayer(playerId);
            if (player) {
              this.stats.recordPlayerLocation(playerId, player.locationId);
            }

            // Track item interactions
            if (action.startsWith('take ') || action.startsWith('drop ')) {
              const itemName = action.split(' ').slice(1).join(' ');
              this.stats.recordItemInteraction(playerId, itemName, action.split(' ')[0]);
            }

            simPlayer.memory.lastAction = action;

            if (this.verbose) {
              console.log(`[Tick ${this.stats.tickCount}] ${simPlayer.name}: ${action} -> ${result.success ? 'OK' : 'FAIL'}`);
              if (!result.success && result.message) {
                console.log(`  ${result.message}`);
              }
            }
          }
        } catch (error) {
          this.stats.recordError(error, `Player action: ${playerId}`);
          if (this.verbose) {
            console.error(`Error processing player ${playerId}:`, error);
          }
        }
      }

      // Advance world time
      this.world.tick();

      // Run tick callbacks
      for (const callback of this.tickCallbacks) {
        try {
          callback(this.world, this.stats);
        } catch (error) {
          this.stats.recordError(error, 'Tick callback');
        }
      }

    } catch (error) {
      this.stats.recordError(error, 'Tick processing');
      if (this.verbose) {
        console.error(`Error in tick ${this.stats.tickCount}:`, error);
      }
    }
  }

  /**
   * Run simulation for specified number of ticks
   */
  async run(ticks = 100, options = {}) {
    this.verbose = options.verbose || false;

    if (!this.world) {
      this.initialize();
    }

    if (this.verbose) {
      console.log(`\nStarting simulation: ${ticks} ticks`);
      console.log('='.repeat(50));
    }

    for (let i = 0; i < ticks; i++) {
      await this.runTick();

      // Progress indicator for long runs
      if (!this.verbose && ticks > 20 && (i + 1) % Math.floor(ticks / 10) === 0) {
        process.stdout.write('.');
      }
    }

    if (!this.verbose && ticks > 20) {
      console.log(); // New line after progress dots
    }

    this.stats.finalize();

    if (this.verbose) {
      console.log('='.repeat(50));
      console.log('Simulation complete\n');
    }

    return this.stats;
  }

  /**
   * Get current simulation state
   */
  getState() {
    return {
      world: this.world.serialize(),
      stats: this.stats.toJSON(),
      players: Array.from(this.simulatedPlayers.entries()).map(([id, simPlayer]) => ({
        id,
        name: simPlayer.name,
        behavior: simPlayer.behavior,
        memory: {
          visitedLocations: Array.from(simPlayer.memory.visitedLocations),
          seenItems: Array.from(simPlayer.memory.seenItems),
          lastAction: simPlayer.memory.lastAction
        }
      }))
    };
  }

  /**
   * Reset simulation
   */
  reset() {
    this.world = null;
    this.actionHandler = null;
    this.simulatedPlayers.clear();
    this.stats = null;
    this.tickCallbacks = [];
  }
}
