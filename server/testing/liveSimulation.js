import { SimulationHarness } from './SimulationHarness.js';
import { visualize } from './visualizer.js';
import { FantasyNarrative } from '../narrative/fantasy/FantasyNarrative.js';

/**
 * Live Simulation Viewer
 * Watch a simulation run in real-time with live stats
 */

const TICK_DELAY = 100; // ms between ticks
const UPDATE_INTERVAL = 10; // Update display every N ticks

class LiveSimulation {
  constructor() {
    this.harness = new SimulationHarness(new FantasyNarrative());
    this.isRunning = false;
    this.currentTick = 0;
    this.maxTicks = 200;
  }

  /**
   * Clear console and move cursor to top
   */
  clearScreen() {
    process.stdout.write('\x1Bc');
  }

  /**
   * Display live stats
   */
  displayLiveStats() {
    this.clearScreen();

    const stats = this.harness.stats;
    const summary = stats.getSummary();

    console.log('═'.repeat(70));
    console.log('              🎮 LIVE SIMULATION - Fantasy Realm 🎮');
    console.log('═'.repeat(70));
    console.log(`Progress: [${this.getProgressBar(this.currentTick, this.maxTicks, 40)}] ${this.currentTick}/${this.maxTicks}`);
    console.log('');

    // Core stats
    console.log('📊 STATS');
    console.log('─'.repeat(70));
    console.log(`  Duration:         ${summary.duration}ms`);
    console.log(`  Ticks:            ${summary.ticks}`);
    console.log(`  World Time:       ${this.harness.world.worldTime}`);
    console.log(`  Time of Day:      ${this.getTimeOfDay()}`);
    console.log('');

    // Action stats
    console.log('⚡ ACTIONS');
    console.log('─'.repeat(70));
    console.log(`  Total:            ${summary.totalActions}`);
    console.log(`  Successful:       ${summary.successfulActions} ✓`);
    console.log(`  Failed:           ${summary.failedActions} ✗`);
    console.log(`  Success Rate:     ${summary.successRate}`);
    console.log(`  Actions/Second:   ${this.getActionsPerSecond().toFixed(0)}`);
    console.log('');

    // Players
    console.log('👥 PLAYERS');
    console.log('─'.repeat(70));
    const players = Array.from(this.harness.world.players.values());
    players.forEach(player => {
      const location = this.harness.world.getLocation(player.locationId);
      const inventorySize = player.inventory.length;
      console.log(`  ${player.name.padEnd(20)} @ ${location?.name || 'Unknown'} [${inventorySize} items]`);
    });
    console.log('');

    // Top actions
    console.log('🎯 TOP ACTIONS');
    console.log('─'.repeat(70));
    const topActions = Array.from(stats.actionsByType.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    topActions.forEach(([action, count]) => {
      const bar = '█'.repeat(Math.min(30, count));
      console.log(`  ${action.padEnd(20)} ${bar} ${count}`);
    });
    console.log('');

    // Recent evolution events
    console.log('🌍 RECENT EVOLUTION EVENTS');
    console.log('─'.repeat(70));
    const recentEvents = stats.evolutionEvents.slice(-5);
    if (recentEvents.length === 0) {
      console.log('  No events yet...');
    } else {
      recentEvents.forEach(event => {
        console.log(`  [Tick ${event.tick.toString().padStart(3)}] ${event.eventType}`);
      });
    }
    console.log('');

    // Evolution summary
    console.log('📈 EVOLUTION SUMMARY');
    console.log('─'.repeat(70));
    const eventTypes = new Map();
    stats.evolutionEvents.forEach(event => {
      const count = eventTypes.get(event.eventType) || 0;
      eventTypes.set(event.eventType, count + 1);
    });

    if (eventTypes.size === 0) {
      console.log('  No evolution events yet...');
    } else {
      Array.from(eventTypes.entries())
        .sort((a, b) => b[1] - a[1])
        .forEach(([type, count]) => {
          console.log(`  ${type.padEnd(30)} ${count} times`);
        });
    }
    console.log('');

    // Location heat map
    console.log('🗺️  LOCATION ACTIVITY');
    console.log('─'.repeat(70));
    const locationVisits = new Map();
    stats.playerPaths.forEach(path => {
      path.forEach(visit => {
        const count = locationVisits.get(visit.locationId) || 0;
        locationVisits.set(visit.locationId, count + 1);
      });
    });

    Array.from(locationVisits.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .forEach(([locId, count]) => {
        const loc = this.harness.world.getLocation(locId);
        const bar = '▓'.repeat(Math.min(20, Math.floor(count / 2)));
        console.log(`  ${(loc?.name || locId).padEnd(30)} ${bar} ${count}`);
      });

    console.log('');
    console.log('═'.repeat(70));
    console.log('  Press Ctrl+C to stop and see final report');
    console.log('═'.repeat(70));
  }

  /**
   * Get progress bar
   */
  getProgressBar(current, max, width) {
    const percentage = current / max;
    const filled = Math.floor(percentage * width);
    const empty = width - filled;
    return '█'.repeat(filled) + '░'.repeat(empty);
  }

  /**
   * Get current time of day
   */
  getTimeOfDay() {
    const townSquare = this.harness.world.getLocation('town_square');
    if (townSquare && townSquare.properties.timeOfDay) {
      const tod = townSquare.properties.timeOfDay;
      return tod === 'day' ? '☀️  Day' : '🌙 Night';
    }
    return '❓ Unknown';
  }

  /**
   * Calculate actions per second
   */
  getActionsPerSecond() {
    const duration = this.harness.stats.getDuration();
    if (duration === 0) return 0;
    return (this.harness.stats.totalActions / duration) * 1000;
  }

  /**
   * Run one tick and update display
   */
  async tick() {
    await this.harness.runTick();
    this.currentTick++;

    if (this.currentTick % UPDATE_INTERVAL === 0 || this.currentTick === 1) {
      this.displayLiveStats();
    }

    if (this.currentTick < this.maxTicks && this.isRunning) {
      setTimeout(() => this.tick(), TICK_DELAY);
    } else {
      this.finish();
    }
  }

  /**
   * Start the simulation
   */
  async start(options = {}) {
    this.maxTicks = options.ticks || 200;
    this.isRunning = true;

    console.log('Initializing simulation...');
    this.harness.initialize();

    // Add players
    this.harness.addSimulatedPlayer('alice', 'Alice the Explorer', 'explorer');
    this.harness.addSimulatedPlayer('bob', 'Bob the Collector', 'collector');
    this.harness.addSimulatedPlayer('charlie', 'Charlie the Social', 'social');
    this.harness.addSimulatedPlayer('diana', 'Diana the Wanderer', 'random');

    console.log('Starting simulation in 2 seconds...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    this.displayLiveStats();
    this.tick();
  }

  /**
   * Finish and show final report
   */
  finish() {
    this.isRunning = false;
    this.harness.stats.finalize();

    console.log('\n\n');
    console.log('═'.repeat(70));
    console.log('           🎉 SIMULATION COMPLETE 🎉');
    console.log('═'.repeat(70));
    console.log('');

    // Generate final report
    const viz = visualize(this.harness.stats);
    viz.generateFullReport();

    console.log('\n💾 To export data: add viz.exportJSON("results.json") to the code\n');
  }

  /**
   * Stop the simulation
   */
  stop() {
    this.isRunning = false;
    this.finish();
  }
}

// Handle Ctrl+C gracefully
let simulation;
process.on('SIGINT', () => {
  console.log('\n\nStopping simulation...\n');
  if (simulation) {
    simulation.stop();
  }
  process.exit(0);
});

// Parse command line arguments
const args = process.argv.slice(2);
const ticksArg = args.find(arg => arg.startsWith('--ticks='));
const ticks = ticksArg ? parseInt(ticksArg.split('=')[1]) : 200;

// Start simulation
simulation = new LiveSimulation();
simulation.start({ ticks });
