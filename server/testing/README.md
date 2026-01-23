# Simulation Testing Framework

This directory contains the simulation testing framework for the text-MMO engine. It allows you to test world evolution, player behaviors, and narrative systems through automated simulation.

## Components

### 1. SimulationHarness.js

The core simulation engine that runs automated tests of your game world.

**Key Classes:**
- `SimulationHarness` - Main harness for running simulations
- `SimulatedPlayer` - AI-controlled player with different behaviors
- `SimulationStats` - Statistics collector and analyzer

**Player Behaviors:**
- `explorer` - Prioritizes visiting new locations
- `collector` - Focuses on finding and taking items
- `social` - Emphasizes communication with other players
- `random` - Takes random actions

**Example Usage:**
```javascript
import { SimulationHarness } from './SimulationHarness.js';
import { FantasyNarrative } from '../narrative/fantasy/FantasyNarrative.js';

const harness = new SimulationHarness(new FantasyNarrative());
harness.initialize();

// Add players
harness.addSimulatedPlayer('player1', 'Alice', 'explorer');
harness.addSimulatedPlayer('player2', 'Bob', 'collector');

// Run simulation
const stats = await harness.run(100, { verbose: true });

// Analyze results
console.log(stats.getSummary());
```

### 2. fantasyTests.js

Comprehensive test suite for the Fantasy narrative with 8 different test scenarios.

**Tests Included:**
1. **Basic Exploration** - Players explore the world
2. **Item Collection** - Tests item pickup mechanics
3. **Social Interactions** - Tests communication commands
4. **Evolution Rules** - Verifies time-based and random events
5. **Herb Respawn** - Tests resource regeneration
6. **Day/Night Cycle** - Tests time-based world changes
7. **Custom Commands** - Tests narrative-specific commands
8. **Stress Test** - Performance test with 10 players, 200 ticks

**Running Tests:**
```bash
# Run all tests
node server/testing/fantasyTests.js

# Or import and run specific tests
import { testBasicExploration } from './fantasyTests.js';
await testBasicExploration();
```

**Example Output:**
```
=== Test: Basic Exploration ===

Results:
- Duration: 245ms
- Total actions: 98
- Success rate: 87.76%
- Unique locations visited: 15 (Alice), 18 (Bob)

Assertions:
  ✓ Players took actions
  ✓ Success rate > 70%
  ✓ Both players moved
  ✓ No errors occurred

✓ Test PASSED
```

### 3. visualizer.js

Visualization and analysis tools for simulation results.

**Key Classes:**
- `SimulationVisualizer` - Generate reports and charts
- `SimulationComparer` - Compare multiple simulation runs

**Features:**
- Summary statistics
- Action breakdown bar charts
- Player movement analysis
- Evolution event timeline
- Activity graphs
- Item interaction analysis
- Performance metrics
- Error reporting
- JSON export

**Example Usage:**
```javascript
import { visualize } from './visualizer.js';

const stats = await harness.run(100);
const viz = visualize(stats);

// Generate full report
viz.generateFullReport();

// Or individual sections
viz.printSummary();
viz.printActionBreakdown();
viz.printPlayerMovement();

// Export data
viz.exportJSON('results.json');
```

**Example Visualization Output:**
```
======================================================================
SIMULATION SUMMARY
======================================================================
Duration:         2453ms
Ticks:            100
Total Actions:    485
  Successful:     423
  Failed:         62
Success Rate:     87.22%
Action Types:     12
Players:          2
Evolution Events: 8
Errors:           0
======================================================================

======================================================================
ACTION BREAKDOWN
======================================================================
look                 ████████████████████████████████ 95
north                ████████████████████ 58
east                 ██████████████ 42
south                ████████████ 35
take Healing Herb    ████████ 24
inventory            ██████ 18
...
```

## Quick Start

### Running Your First Simulation

```javascript
import { SimulationHarness } from './server/testing/SimulationHarness.js';
import { visualize } from './server/testing/visualizer.js';
import { FantasyNarrative } from './server/narrative/fantasy/FantasyNarrative.js';

// Create and initialize
const harness = new SimulationHarness(new FantasyNarrative());
harness.initialize();

// Add some players
harness.addSimulatedPlayer('p1', 'Explorer', 'explorer');
harness.addSimulatedPlayer('p2', 'Collector', 'collector');

// Run simulation
const stats = await harness.run(50, { verbose: false });

// Visualize results
const viz = visualize(stats);
viz.generateFullReport();
```

### Running the Test Suite

```bash
cd /path/to/text-mmo
node server/testing/fantasyTests.js
```

## Advanced Features

### Custom Tick Callbacks

Monitor and react to simulation events in real-time:

```javascript
harness.onTick((world, stats) => {
  // Check for specific conditions
  const herbs = world.getEntitiesInLocation('deep_forest', 'item')
    .filter(item => item.hasTag('herb'));

  console.log(`Tick ${stats.tickCount}: ${herbs.length} herbs in forest`);
});
```

### Comparing Simulations

Compare different configurations or narratives:

```javascript
import { compare } from './visualizer.js';

const run1Stats = await harness1.run(100);
const run2Stats = await harness2.run(100);

const comparer = compare([
  { name: 'Default Config', stats: run1Stats },
  { name: 'Fast Respawn', stats: run2Stats }
]);

comparer.printComparison();
```

### Queuing Actions

Control specific player behavior:

```javascript
const player = harness.addSimulatedPlayer('test', 'Tester', 'explorer');

// Queue specific actions
player.queueActions([
  'east',
  'north',
  'take Healing Herb',
  'inventory'
]);

// Run simulation
await harness.run(10);
```

## Statistics Collected

The simulation harness tracks:
- Total actions (successful/failed)
- Action types and frequencies
- Player movement paths
- Item interactions
- Evolution events
- Errors and exceptions
- Performance metrics

## Best Practices

1. **Start Small** - Begin with short simulations (10-20 ticks) to debug
2. **Use Verbose Mode** - Enable `verbose: true` when developing tests
3. **Track Evolution** - Use tick callbacks to monitor world changes
4. **Export Data** - Save results for later analysis
5. **Compare Runs** - Test changes by comparing before/after simulations
6. **Mix Behaviors** - Use different player behaviors for realistic testing

## Performance Guidelines

- 100 ticks with 2 players: ~250ms
- 200 ticks with 10 players: ~3-5s
- Keep tick counts reasonable for CI/CD (< 5s per test)
- Use verbose mode only for debugging (adds overhead)

## Creating Tests for New Narratives

When creating a new narrative, follow this pattern:

```javascript
export async function testMyNarrative() {
  const harness = new SimulationHarness(new MyNarrative());
  harness.initialize();

  // Add players
  harness.addSimulatedPlayer('p1', 'Test Player', 'explorer');

  // Run simulation
  const stats = await harness.run(50);

  // Verify expectations
  const assertions = {
    'Basic requirement': stats.totalActions > 0,
    'Success rate acceptable': stats.getSuccessRate() > 70,
    'No errors': stats.errors.length === 0
  };

  // Report results
  console.log('Assertions:');
  Object.entries(assertions).forEach(([name, passed]) => {
    console.log(`  ${passed ? '✓' : '✗'} ${name}`);
  });

  return { passed: Object.values(assertions).every(v => v), stats };
}
```

## Troubleshooting

**Problem:** Tests are failing with low success rate
- Check your narrative's world connectivity
- Verify items are properly configured
- Review error reports in the stats

**Problem:** Evolution events not triggering
- Ensure you're running enough ticks (check rule intervals)
- Verify evolution rules are registered
- Use verbose mode to see event logs

**Problem:** Players not moving
- Check that locations have proper exits
- Verify start location is set
- Review player behavior logic

## Next Steps

- Run the Fantasy test suite to see examples
- Create tests for your own narratives
- Use visualization to identify gameplay issues
- Tune evolution rules based on simulation data
