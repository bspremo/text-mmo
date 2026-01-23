import { SimulationHarness } from './SimulationHarness.js';
import { FantasyNarrative } from '../narrative/fantasy/FantasyNarrative.js';

/**
 * Long-term Simulation Analyzer
 * Runs multi-year simulations and analyzes world development
 */

class LongTermAnalyzer {
  constructor() {
    this.harness = new SimulationHarness(new FantasyNarrative());
    this.snapshots = [];
    this.snapshotInterval = 200; // Snapshot every 200 ticks (5 days)
  }

  /**
   * Take a snapshot of current world state
   */
  takeSnapshot(tick) {
    const world = this.harness.world;
    const stats = this.harness.stats;

    // Player analysis
    const players = Array.from(world.players.values()).map(player => ({
      id: player.id,
      name: player.name,
      location: world.getLocation(player.locationId)?.name,
      inventorySize: player.inventory.length,
      inventory: player.inventory.map(id => world.getEntity(id)?.name)
    }));

    // Location item counts
    const locationItems = new Map();
    world.locations.forEach((location, id) => {
      const items = world.getEntitiesInLocation(id, 'item');
      locationItems.set(location.name, items.length);
    });

    // NPC locations
    const npcs = Array.from(world.entities.values())
      .filter(e => e.type === 'npc')
      .map(npc => ({
        name: npc.name,
        location: world.getLocation(npc.locationId)?.name
      }));

    const snapshot = {
      tick,
      worldTime: world.worldTime,
      players,
      locationItems: Object.fromEntries(locationItems),
      npcs,
      totalActions: stats.totalActions,
      totalEvolutionEvents: stats.evolutionEvents.length,
      timeOfDay: world.getLocation('town_square')?.properties?.timeOfDay || 'unknown'
    };

    this.snapshots.push(snapshot);
    return snapshot;
  }

  /**
   * Run simulation with periodic snapshots
   */
  async run(ticks) {
    console.log(`\n${'═'.repeat(70)}`);
    console.log(`  LONG-TERM SIMULATION: ${ticks} ticks (${(ticks / 40).toFixed(1)} days)`);
    console.log('═'.repeat(70));
    console.log('Initializing...\n');

    this.harness.initialize();

    // Add diverse players
    this.harness.addSimulatedPlayer('alice', 'Alice the Explorer', 'explorer');
    this.harness.addSimulatedPlayer('bob', 'Bob the Collector', 'collector');
    this.harness.addSimulatedPlayer('charlie', 'Charlie the Social', 'social');
    this.harness.addSimulatedPlayer('diana', 'Diana the Wanderer', 'random');

    console.log('Players:');
    console.log('  🗺️  Alice the Explorer');
    console.log('  🎒 Bob the Collector');
    console.log('  💬 Charlie the Social');
    console.log('  🎲 Diana the Wanderer');
    console.log('');

    const startTime = Date.now();
    const updateInterval = Math.floor(ticks / 20); // 20 updates

    // Initial snapshot
    this.takeSnapshot(0);

    for (let i = 0; i < ticks; i++) {
      await this.harness.runTick();

      // Progress updates
      if (i % updateInterval === 0 && i > 0) {
        const pct = ((i / ticks) * 100).toFixed(1);
        const day = (i / 40).toFixed(1);
        process.stdout.write(`\rProgress: ${pct}% (Day ${day}) - ${this.harness.stats.totalActions} actions, ${this.harness.stats.evolutionEvents.length} events`);
      }

      // Take periodic snapshots
      if (i % this.snapshotInterval === 0 && i > 0) {
        this.takeSnapshot(i);
      }
    }

    const duration = Date.now() - startTime;
    this.harness.stats.finalize();

    // Final snapshot
    this.takeSnapshot(ticks);

    console.log(`\n\nSimulation complete in ${(duration / 1000).toFixed(1)}s\n`);

    return this.analyze();
  }

  /**
   * Analyze world development over time
   */
  analyze() {
    const stats = this.harness.stats;
    const world = this.harness.world;

    console.log('═'.repeat(70));
    console.log('  WORLD DEVELOPMENT ANALYSIS');
    console.log('═'.repeat(70));

    // Timeline overview
    const totalDays = (stats.tickCount / 40).toFixed(1);
    const totalCycles = Math.floor(stats.tickCount / 20);

    console.log('\n📅 TIMELINE');
    console.log('─'.repeat(70));
    console.log(`  Total ticks:      ${stats.tickCount}`);
    console.log(`  In-game days:     ${totalDays} days`);
    console.log(`  Day/night cycles: ${totalCycles} transitions`);
    console.log(`  Real time:        ${(stats.getDuration() / 1000).toFixed(1)}s`);

    // Player journey analysis
    console.log('\n👥 CHARACTER DEVELOPMENT');
    console.log('─'.repeat(70));

    const players = Array.from(world.players.values());
    players.forEach(player => {
      const path = stats.playerPaths.get(player.id);
      const uniqueLocations = new Set(path.map(p => p.locationId)).size;
      const currentLocation = world.getLocation(player.locationId);
      const inventorySize = player.inventory.length;
      const inventory = player.inventory.map(id => world.getEntity(id)?.name).filter(n => n);

      console.log(`\n  ${player.name}`);
      console.log(`    Journey:      ${path.length} locations visited`);
      console.log(`    Exploration:  ${uniqueLocations}/${world.locations.size} unique locations discovered`);
      console.log(`    Current:      ${currentLocation?.name || 'Unknown'}`);
      console.log(`    Inventory:    ${inventorySize} items`);
      if (inventory.length > 0) {
        console.log(`    Carrying:     ${inventory.join(', ')}`);
      }

      // Find most visited location
      const locationCounts = new Map();
      path.forEach(p => {
        const count = locationCounts.get(p.locationId) || 0;
        locationCounts.set(p.locationId, count + 1);
      });
      const favorite = Array.from(locationCounts.entries())
        .sort((a, b) => b[1] - a[1])[0];
      const favLocation = world.getLocation(favorite[0]);
      console.log(`    Favorite:     ${favLocation?.name} (${favorite[1]} visits)`);
    });

    // World state changes
    console.log('\n\n🌍 WORLD STATE EVOLUTION');
    console.log('─'.repeat(70));

    // Evolution event breakdown
    const eventTypes = new Map();
    stats.evolutionEvents.forEach(event => {
      const count = eventTypes.get(event.eventType) || 0;
      eventTypes.set(event.eventType, count + 1);
    });

    console.log('\n  Evolution Events:');
    Array.from(eventTypes.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([type, count]) => {
        console.log(`    ${type.padEnd(30)} ${count} times`);
      });

    // Item distribution over time
    console.log('\n  Resource Dynamics:');
    const firstSnapshot = this.snapshots[0];
    const lastSnapshot = this.snapshots[this.snapshots.length - 1];

    const totalItemsStart = Object.values(firstSnapshot.locationItems).reduce((a, b) => a + b, 0);
    const totalItemsEnd = Object.values(lastSnapshot.locationItems).reduce((a, b) => a + b, 0);
    const itemChange = totalItemsEnd - totalItemsStart;

    console.log(`    Initial items in world:  ${totalItemsStart}`);
    console.log(`    Final items in world:    ${totalItemsEnd}`);
    console.log(`    Net change:              ${itemChange > 0 ? '+' : ''}${itemChange}`);

    const playerItemsEnd = lastSnapshot.players.reduce((sum, p) => sum + p.inventorySize, 0);
    console.log(`    Items in player inventory: ${playerItemsEnd}`);

    // Herb respawn tracking
    const herbRespawns = stats.evolutionEvents.filter(e => e.eventType === 'Healing Herb Respawn').length;
    console.log(`    Herb respawn events:     ${herbRespawns}`);

    // Location popularity over time
    console.log('\n\n🗺️  GEOGRAPHIC PATTERNS');
    console.log('─'.repeat(70));

    const locationVisits = new Map();
    stats.playerPaths.forEach(path => {
      path.forEach(visit => {
        const loc = world.getLocation(visit.locationId);
        if (loc) {
          const count = locationVisits.get(loc.name) || 0;
          locationVisits.set(loc.name, count + 1);
        }
      });
    });

    console.log('\n  Most Popular Locations:');
    Array.from(locationVisits.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([name, visits]) => {
        const bar = '█'.repeat(Math.min(40, Math.floor(visits / 10)));
        console.log(`    ${name.padEnd(30)} ${bar} ${visits}`);
      });

    // NPC tracking
    console.log('\n\n🧙 NPC ACTIVITY');
    console.log('─'.repeat(70));

    const npcs = Array.from(world.entities.values()).filter(e => e.type === 'npc');
    console.log(`\n  Total NPCs: ${npcs.length}`);

    npcs.forEach(npc => {
      const location = world.getLocation(npc.locationId);
      console.log(`    ${npc.name.padEnd(30)} @ ${location?.name || 'Unknown'}`);
    });

    const strangerMovements = stats.evolutionEvents.filter(e => e.eventType === 'Stranger Movement').length;
    console.log(`\n  Mysterious Stranger movements: ${strangerMovements}`);
    console.log(`    (Wandered every ~15 ticks through the forest)`);

    // Social interaction analysis
    console.log('\n\n💬 SOCIAL DYNAMICS');
    console.log('─'.repeat(70));

    const sayActions = Array.from(stats.actionsByType.entries())
      .filter(([action]) => action.startsWith('say'))
      .reduce((sum, [, count]) => sum + count, 0);

    const emoteActions = Array.from(stats.actionsByType.entries())
      .filter(([action]) => action.startsWith('emote'))
      .reduce((sum, [, count]) => sum + count, 0);

    console.log(`  Total conversations: ${sayActions} messages`);
    console.log(`  Total emotes:        ${emoteActions} actions`);
    console.log(`  Social actions/day:  ${(sayActions + emoteActions) / parseFloat(totalDays)}`);

    // Most common phrases
    const topSayActions = Array.from(stats.actionsByType.entries())
      .filter(([action]) => action.startsWith('say'))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    if (topSayActions.length > 0) {
      console.log('\n  Most common phrases:');
      topSayActions.forEach(([action, count]) => {
        const phrase = action.replace('say ', '');
        console.log(`    "${phrase}" - ${count} times`);
      });
    }

    // Snapshot timeline
    console.log('\n\n📸 WORLD SNAPSHOTS OVER TIME');
    console.log('─'.repeat(70));

    const snapshotsToShow = [0, Math.floor(this.snapshots.length / 4), Math.floor(this.snapshots.length / 2), this.snapshots.length - 1];

    snapshotsToShow.forEach(idx => {
      const snap = this.snapshots[idx];
      const day = (snap.tick / 40).toFixed(1);
      console.log(`\n  Day ${day} (Tick ${snap.tick}):`);
      console.log(`    Time:       ${snap.timeOfDay}`);
      console.log(`    Actions:    ${snap.totalActions}`);
      console.log(`    Events:     ${snap.totalEvolutionEvents}`);
      console.log(`    Player inventories: ${snap.players.map(p => `${p.name}: ${p.inventorySize}`).join(', ')}`);
    });

    // Final summary
    console.log('\n\n🎯 FINAL STATISTICS');
    console.log('─'.repeat(70));
    console.log(`  Total actions:       ${stats.totalActions}`);
    console.log(`  Success rate:        ${stats.getSuccessRate().toFixed(2)}%`);
    console.log(`  Actions per day:     ${(stats.totalActions / parseFloat(totalDays)).toFixed(1)}`);
    console.log(`  Evolution events:    ${stats.evolutionEvents.length}`);
    console.log(`  Events per day:      ${(stats.evolutionEvents.length / parseFloat(totalDays)).toFixed(1)}`);
    console.log(`  Errors:              ${stats.errors.length}`);

    console.log('\n' + '═'.repeat(70));
    console.log('  NARRATIVE SUMMARY');
    console.log('═'.repeat(70));

    this.generateNarrative(totalDays);

    return {
      stats: stats.toJSON(),
      snapshots: this.snapshots,
      analysis: {
        totalDays: parseFloat(totalDays),
        players: players.map(p => ({
          name: p.name,
          inventorySize: p.inventory.length
        })),
        locationVisits: Object.fromEntries(locationVisits),
        eventTypes: Object.fromEntries(eventTypes)
      }
    };
  }

  /**
   * Generate narrative summary
   */
  generateNarrative(totalDays) {
    const stats = this.harness.stats;
    const world = this.harness.world;

    console.log('\n');

    const herbRespawns = stats.evolutionEvents.filter(e => e.eventType === 'Healing Herb Respawn').length;
    const merchantVisits = stats.evolutionEvents.filter(e => e.eventType === 'Wandering Merchant').length;
    const cycles = Math.floor(stats.tickCount / 20);

    console.log(`Over ${totalDays} days in the Forgotten Realm, four adventurers lived through`);
    console.log(`${cycles} day and night cycles. The world remained alive and dynamic:`);
    console.log('');

    console.log(`🌿 The Deep Forest regenerated herbs ${herbRespawns} times, providing`);
    console.log(`   resources for the adventurers throughout their journey.`);
    console.log('');

    console.log(`🛒 A wandering merchant appeared in Town Square ${merchantVisits} times,`);
    console.log(`   bringing goods and news from distant lands.`);
    console.log('');

    console.log(`👤 The Mysterious Stranger wandered through the forest locations,`);
    console.log(`   appearing and disappearing like a ghost among the ancient trees.`);
    console.log('');

    const players = Array.from(world.players.values());
    const totalItems = players.reduce((sum, p) => sum + p.inventory.length, 0);

    console.log(`The four adventurers performed ${stats.totalActions} actions together,`);
    console.log(`collecting ${totalItems} items and exploring every corner of the realm.`);
    console.log(`Town Square remained the beating heart of the world, where paths`);
    console.log(`crossed and stories were shared.`);
    console.log('');

    if (stats.errors.length === 0) {
      console.log(`✨ Throughout this entire journey, the world ran flawlessly with no errors.`);
    }

    console.log('');
  }
}

// Parse arguments
const args = process.argv.slice(2);
const ticksArg = args.find(arg => arg.startsWith('--ticks='));
const daysArg = args.find(arg => arg.startsWith('--days='));

let ticks;
if (daysArg) {
  const days = parseFloat(daysArg.split('=')[1]);
  ticks = Math.floor(days * 40);
  console.log(`Running ${days} day simulation (${ticks} ticks)...`);
} else if (ticksArg) {
  ticks = parseInt(ticksArg.split('=')[1]);
} else {
  // Default: 1 year
  ticks = 365 * 40; // 14,600 ticks
  console.log(`Running 1 year simulation (${ticks} ticks)...`);
}

const analyzer = new LongTermAnalyzer();
analyzer.run(ticks).catch(console.error);
