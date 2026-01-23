import { SimulationHarness } from './SimulationHarness.js';
import { FantasyNarrative } from '../narrative/fantasy/FantasyNarrative.js';

/**
 * Test Suite for Fantasy Narrative
 *
 * These tests verify that the Fantasy world functions correctly through simulation
 */

/**
 * Test 1: Basic World Exploration
 * Simulates players exploring the entire world
 */
export async function testBasicExploration() {
  console.log('\n=== Test: Basic World Exploration ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  // Add explorer players
  harness.addSimulatedPlayer('player1', 'Explorer Alice', 'explorer');
  harness.addSimulatedPlayer('player2', 'Explorer Bob', 'explorer');

  // Run simulation
  const stats = await harness.run(50, { verbose: false });

  // Analyze results
  console.log('Results:');
  console.log(`- Duration: ${stats.getDuration()}ms`);
  console.log(`- Total actions: ${stats.totalActions}`);
  console.log(`- Success rate: ${stats.getSuccessRate().toFixed(2)}%`);
  console.log(`- Unique locations visited: ${stats.playerPaths.get('player1').length} (Alice), ${stats.playerPaths.get('player2').length} (Bob)`);

  // Verify expectations
  const assertions = {
    'Players took actions': stats.totalActions > 0,
    'Success rate > 70%': stats.getSuccessRate() > 70,
    'Both players moved': stats.playerPaths.size === 2,
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 2: Item Collection
 * Tests that collectors can find and take items
 */
export async function testItemCollection() {
  console.log('\n=== Test: Item Collection ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  // Add collector players
  harness.addSimulatedPlayer('collector1', 'Collector Charlie', 'collector');
  harness.addSimulatedPlayer('collector2', 'Collector Dana', 'collector');

  // Run simulation
  const stats = await harness.run(100, { verbose: false });

  // Count item interactions
  const takeActions = Array.from(stats.actionsByType.entries())
    .filter(([action]) => action.startsWith('take'))
    .reduce((sum, [, count]) => sum + count, 0);

  console.log('Results:');
  console.log(`- Total actions: ${stats.totalActions}`);
  console.log(`- Take actions: ${takeActions}`);
  console.log(`- Item interactions: ${stats.itemInteractions.size}`);
  console.log(`- Success rate: ${stats.getSuccessRate().toFixed(2)}%`);

  // Verify expectations
  const assertions = {
    'Items were taken': takeActions > 0,
    'Item interactions recorded': stats.itemInteractions.size > 0,
    'Success rate > 60%': stats.getSuccessRate() > 60,
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 3: Social Interactions
 * Tests player communication and presence detection
 */
export async function testSocialInteractions() {
  console.log('\n=== Test: Social Interactions ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  // Add social players all starting in same location
  harness.addSimulatedPlayer('social1', 'Social Emma', 'social', 'town_square');
  harness.addSimulatedPlayer('social2', 'Social Frank', 'social', 'town_square');
  harness.addSimulatedPlayer('social3', 'Social Grace', 'social', 'town_square');

  // Run simulation
  const stats = await harness.run(75, { verbose: false });

  // Count social actions
  const sayActions = Array.from(stats.actionsByType.entries())
    .filter(([action]) => action.startsWith('say'))
    .reduce((sum, [, count]) => sum + count, 0);

  const emoteActions = Array.from(stats.actionsByType.entries())
    .filter(([action]) => action.startsWith('emote'))
    .reduce((sum, [, count]) => sum + count, 0);

  const socialActions = sayActions + emoteActions;

  console.log('Results:');
  console.log(`- Total actions: ${stats.totalActions}`);
  console.log(`- Say actions: ${sayActions}`);
  console.log(`- Emote actions: ${emoteActions}`);
  console.log(`- Total social actions: ${socialActions}`);
  console.log(`- Success rate: ${stats.getSuccessRate().toFixed(2)}%`);

  // Verify expectations
  const assertions = {
    'Social actions occurred': socialActions > 0,
    'Say commands used': sayActions > 0,
    'Multiple action types': stats.actionsByType.size > 3,
    'Success rate > 70%': stats.getSuccessRate() > 70,
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 4: Evolution Rules
 * Tests that time-based and random events trigger correctly
 */
export async function testEvolutionRules() {
  console.log('\n=== Test: Evolution Rules ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  // Track evolution events
  const evolutionLog = [];
  harness.onTick((world, stats) => {
    if (stats.evolutionEvents.length > evolutionLog.length) {
      const newEvents = stats.evolutionEvents.slice(evolutionLog.length);
      evolutionLog.push(...newEvents);
    }
  });

  // Add one player to keep world active
  harness.addSimulatedPlayer('observer', 'Observer Hugo', 'random');

  // Run for enough ticks to trigger events
  const stats = await harness.run(100, { verbose: false });

  console.log('Results:');
  console.log(`- Total evolution events: ${stats.evolutionEvents.length}`);
  console.log(`- World time: ${harness.world.worldTime}`);

  // Analyze event types
  const eventTypes = new Map();
  stats.evolutionEvents.forEach(event => {
    const count = eventTypes.get(event.eventType) || 0;
    eventTypes.set(event.eventType, count + 1);
  });

  console.log('\nEvent breakdown:');
  eventTypes.forEach((count, type) => {
    console.log(`  - ${type}: ${count}`);
  });

  // Verify expectations
  const assertions = {
    'Evolution events triggered': stats.evolutionEvents.length > 0,
    'Multiple event types': eventTypes.size > 1,
    'World time advanced': harness.world.worldTime >= 100,
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 5: Herb Respawn System
 * Tests the resource respawn evolution rule
 */
export async function testHerbRespawn() {
  console.log('\n=== Test: Herb Respawn System ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  // Add collector focused on herbs
  const collector = harness.addSimulatedPlayer('herbalist', 'Herbalist Iris', 'collector');

  // Force player to deep forest
  const player = harness.world.getPlayer('herbalist');
  harness.world.moveEntity('herbalist', 'deep_forest');

  // Track herb count over time
  const herbCounts = [];
  harness.onTick((world) => {
    const herbs = world.getEntitiesInLocation('deep_forest', 'item')
      .filter(item => item.hasTag('herb'));
    herbCounts.push(herbs.length);
  });

  // Run for long enough to see respawn (every 50 ticks)
  const stats = await harness.run(150, { verbose: false });

  console.log('Results:');
  console.log(`- Initial herbs: ${herbCounts[0]}`);
  console.log(`- Final herbs: ${herbCounts[herbCounts.length - 1]}`);
  console.log(`- Min herbs: ${Math.min(...herbCounts)}`);
  console.log(`- Max herbs: ${Math.max(...herbCounts)}`);

  // Check for respawn events
  const respawnEvents = stats.evolutionEvents.filter(e =>
    e.eventType === 'Healing Herb Respawn'
  );

  console.log(`- Respawn events: ${respawnEvents.length}`);

  // Verify expectations
  const assertions = {
    'Herbs existed initially': herbCounts[0] > 0,
    'Herb count fluctuated': Math.max(...herbCounts) !== Math.min(...herbCounts),
    'Respawn events occurred': respawnEvents.length > 0,
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 6: Day/Night Cycle
 * Tests the time-based day/night system
 */
export async function testDayNightCycle() {
  console.log('\n=== Test: Day/Night Cycle ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  harness.addSimulatedPlayer('timekeeper', 'Timekeeper Jack', 'random');

  // Track time of day changes
  const timeChanges = [];
  let lastTimeOfDay = null;

  harness.onTick((world) => {
    const townSquare = world.getLocation('town_square');
    if (townSquare && townSquare.properties.timeOfDay !== lastTimeOfDay) {
      timeChanges.push({
        tick: world.worldTime,
        timeOfDay: townSquare.properties.timeOfDay
      });
      lastTimeOfDay = townSquare.properties.timeOfDay;
    }
  });

  // Run long enough to see multiple cycles (20 ticks per cycle)
  const stats = await harness.run(100, { verbose: false });

  console.log('Results:');
  console.log(`- Time changes: ${timeChanges.length}`);
  console.log(`- Final world time: ${harness.world.worldTime}`);

  console.log('\nTime change log:');
  timeChanges.forEach(change => {
    console.log(`  Tick ${change.tick}: ${change.timeOfDay}`);
  });

  // Verify expectations
  const assertions = {
    'Time changes occurred': timeChanges.length > 0,
    'Multiple cycles': timeChanges.length >= 4,
    'Day and night both present': timeChanges.some(c => c.timeOfDay === 'day') &&
                                   timeChanges.some(c => c.timeOfDay === 'night'),
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 7: Custom Commands
 * Tests narrative-specific custom commands (meditate in crystal cave)
 */
export async function testCustomCommands() {
  console.log('\n=== Test: Custom Commands ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  const player = harness.addSimulatedPlayer('meditator', 'Meditator Kay', 'explorer');

  // Queue specific actions: go to crystal cave and meditate
  player.queueActions([
    'east',           // town_square -> forest_entrance
    'north',          // forest_entrance -> deep_forest
    'east',           // deep_forest -> crystal_cave
    'meditate',       // Should work here
    'look',
    'west',           // crystal_cave -> deep_forest
    'meditate'        // Should fail outside crystal cave
  ]);

  // Track meditate commands
  let meditateAttempts = 0;
  let meditateSuccesses = 0;
  let meditateFails = 0;

  harness.onTick((world, stats) => {
    const recentActions = stats.actionsByType.get('meditate') || 0;
    if (recentActions > meditateAttempts) {
      meditateAttempts = recentActions;
      // Check last action result
      const lastActionSuccess = stats.successfulActions > 0;
      if (lastActionSuccess) {
        meditateSuccesses++;
      } else {
        meditateFails++;
      }
    }
  });

  // Run simulation
  const stats = await harness.run(20, { verbose: false });

  console.log('Results:');
  console.log(`- Total actions: ${stats.totalActions}`);
  console.log(`- Meditate attempts: ${stats.actionsByType.get('meditate') || 0}`);

  // Get action history
  const meditateCount = stats.actionsByType.get('meditate') || 0;

  console.log(`- Meditate commands issued: ${meditateCount}`);

  // Verify expectations
  const assertions = {
    'Custom command exists': meditateCount > 0,
    'Command was attempted': meditateCount >= 1,
    'Actions completed': stats.totalActions > 0,
    'No errors occurred': stats.errors.length === 0
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Test 8: Stress Test
 * Tests system performance with many players and long duration
 */
export async function testStressTest() {
  console.log('\n=== Test: Stress Test (10 players, 200 ticks) ===\n');

  const harness = new SimulationHarness(new FantasyNarrative());
  harness.initialize();

  // Add many players with different behaviors
  harness.addSimulatedPlayer('p1', 'Player 1', 'explorer');
  harness.addSimulatedPlayer('p2', 'Player 2', 'collector');
  harness.addSimulatedPlayer('p3', 'Player 3', 'social');
  harness.addSimulatedPlayer('p4', 'Player 4', 'random');
  harness.addSimulatedPlayer('p5', 'Player 5', 'explorer');
  harness.addSimulatedPlayer('p6', 'Player 6', 'collector');
  harness.addSimulatedPlayer('p7', 'Player 7', 'social');
  harness.addSimulatedPlayer('p8', 'Player 8', 'random');
  harness.addSimulatedPlayer('p9', 'Player 9', 'explorer');
  harness.addSimulatedPlayer('p10', 'Player 10', 'collector');

  console.log('Running stress test...');
  const startTime = Date.now();
  const stats = await harness.run(200, { verbose: false });
  const duration = Date.now() - startTime;

  console.log('\nResults:');
  console.log(`- Duration: ${duration}ms`);
  console.log(`- Ticks: ${stats.tickCount}`);
  console.log(`- Total actions: ${stats.totalActions}`);
  console.log(`- Actions per second: ${(stats.totalActions / (duration / 1000)).toFixed(2)}`);
  console.log(`- Success rate: ${stats.getSuccessRate().toFixed(2)}%`);
  console.log(`- Evolution events: ${stats.evolutionEvents.length}`);
  console.log(`- Errors: ${stats.errors.length}`);

  // Verify expectations
  const assertions = {
    'Completed all ticks': stats.tickCount === 200,
    'All players active': stats.playerPaths.size === 10,
    'Many actions executed': stats.totalActions > 500,
    'Success rate > 60%': stats.getSuccessRate() > 60,
    'Reasonable performance': duration < 10000, // Under 10 seconds
    'No critical errors': stats.errors.length < 5
  };

  console.log('\nAssertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  const allPassed = Object.values(assertions).every(v => v);
  console.log(`\n${allPassed ? '✓ Test PASSED' : '✗ Test FAILED'}`);

  return { passed: allPassed, stats, assertions };
}

/**
 * Run all tests
 */
export async function runAllTests() {
  console.log('\n' + '='.repeat(60));
  console.log('Fantasy Narrative Test Suite');
  console.log('='.repeat(60));

  const tests = [
    { name: 'Basic Exploration', fn: testBasicExploration },
    { name: 'Item Collection', fn: testItemCollection },
    { name: 'Social Interactions', fn: testSocialInteractions },
    { name: 'Evolution Rules', fn: testEvolutionRules },
    { name: 'Herb Respawn', fn: testHerbRespawn },
    { name: 'Day/Night Cycle', fn: testDayNightCycle },
    { name: 'Custom Commands', fn: testCustomCommands },
    { name: 'Stress Test', fn: testStressTest }
  ];

  const results = [];

  for (const test of tests) {
    try {
      const result = await test.fn();
      results.push({ name: test.name, ...result });
    } catch (error) {
      console.error(`\n✗ Test "${test.name}" crashed:`, error.message);
      results.push({ name: test.name, passed: false, error });
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('Test Summary');
  console.log('='.repeat(60));

  results.forEach(result => {
    console.log(`${result.passed ? '✓' : '✗'} ${result.name}`);
  });

  const passedCount = results.filter(r => r.passed).length;
  console.log(`\nTotal: ${passedCount}/${results.length} tests passed`);

  return results;
}

// If run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests()
    .then(results => {
      const allPassed = results.every(r => r.passed);
      process.exit(allPassed ? 0 : 1);
    })
    .catch(error => {
      console.error('Test suite failed:', error);
      process.exit(1);
    });
}
