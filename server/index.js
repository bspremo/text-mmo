import { GameDatabase } from './database/Database.js';
import { World } from './engine/World.js';
import { ActionHandler } from './engine/Action.js';
import { GameServer } from './network/Server.js';
import { EvolutionEngine } from './engine/Evolution.js';
import { NarrativeLoader } from './narrative/NarrativeLoader.js';
import { FantasyNarrative } from './narrative/fantasy/FantasyNarrative.js';

/**
 * Main server application
 */
class GameApplication {
  constructor() {
    this.database = null;
    this.world = null;
    this.actionHandler = null;
    this.server = null;
    this.evolutionEngine = null;
    this.narrativeLoader = null;
  }

  /**
   * Initialize the application
   */
  async init() {
    console.log('Initializing Text-Based MMO Server...\n');

    // Initialize database
    this.database = new GameDatabase('./data/world.db');
    await this.database.init();

    // Setup narrative loader
    this.narrativeLoader = new NarrativeLoader();
    this.narrativeLoader.register('fantasy', new FantasyNarrative());

    // Try to load existing world, or create new one
    this.world = this.database.loadWorld();

    if (!this.world) {
      console.log('No existing world found. Creating new world from narrative...\n');
      const { world, narrative } = await this.narrativeLoader.load('fantasy');
      this.world = world;

      // Register narrative-specific commands
      this.actionHandler = new ActionHandler(this.world);
      narrative.registerCustomCommands(this.actionHandler);

      // Setup evolution rules
      this.evolutionEngine = new EvolutionEngine(this.world, this.database);
      const rules = narrative.getEvolutionRules();
      rules.forEach(rule => this.evolutionEngine.addRule(rule));

      // Save initial world state
      this.database.saveWorld(this.world);
      console.log('World created and saved.\n');
    } else {
      console.log('Loaded existing world from database.\n');

      // Setup action handler
      this.actionHandler = new ActionHandler(this.world);

      // Re-register narrative commands
      const narrative = new FantasyNarrative();
      narrative.registerCustomCommands(this.actionHandler);

      // Setup evolution engine with rules
      this.evolutionEngine = new EvolutionEngine(this.world, this.database);
      const rules = narrative.getEvolutionRules();
      rules.forEach(rule => this.evolutionEngine.addRule(rule));
    }

    // Display world info
    console.log(`World: ${this.world.metadata.name || 'Unnamed'}`);
    console.log(`Locations: ${this.world.locations.size}`);
    console.log(`Entities: ${this.world.entities.size}`);
    console.log(`World Time: ${this.world.worldTime}\n`);

    // Start game server
    const port = process.env.PORT || 8080;
    this.server = new GameServer(this.world, this.actionHandler, port);
    await this.server.start();

    // Start evolution engine
    this.evolutionEngine.start();

    // Setup auto-save
    this.setupAutoSave();

    console.log('\nServer ready! Players can connect now.\n');
  }

  /**
   * Setup automatic world state saving
   */
  setupAutoSave() {
    const SAVE_INTERVAL = 5 * 60 * 1000; // 5 minutes

    setInterval(() => {
      console.log('Auto-saving world state...');
      this.database.saveWorld(this.world);
    }, SAVE_INTERVAL);
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    console.log('\n\nShutting down server...');

    // Stop evolution engine
    if (this.evolutionEngine) {
      this.evolutionEngine.stop();
    }

    // Stop game server
    if (this.server) {
      this.server.stop();
    }

    // Save world state
    if (this.world && this.database) {
      console.log('Saving world state...');
      this.database.saveWorld(this.world);
    }

    // Close database
    if (this.database) {
      this.database.close();
    }

    console.log('Server shut down gracefully.');
    process.exit(0);
  }
}

// Create and start application
const app = new GameApplication();

app.init().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

// Handle shutdown signals
process.on('SIGINT', () => app.shutdown());
process.on('SIGTERM', () => app.shutdown());

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  app.shutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
});
