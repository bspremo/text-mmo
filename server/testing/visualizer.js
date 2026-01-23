/**
 * Visualization and Analysis Tools for Simulation Results
 *
 * Provides various ways to analyze and visualize simulation data
 */

/**
 * Generate ASCII bar chart
 */
function generateBarChart(data, width = 50, showValues = true) {
  if (data.length === 0) return '';

  const maxValue = Math.max(...data.map(d => d.value));
  const lines = [];

  data.forEach(item => {
    const barLength = Math.round((item.value / maxValue) * width);
    const bar = '█'.repeat(barLength);
    const label = item.label.padEnd(20);
    const value = showValues ? ` ${item.value}` : '';
    lines.push(`${label} ${bar}${value}`);
  });

  return lines.join('\n');
}

/**
 * Generate ASCII line chart
 */
function generateLineChart(values, height = 10, width = 60) {
  if (values.length === 0) return '';

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const lines = [];
  for (let y = height; y >= 0; y--) {
    let line = '';
    const threshold = min + (range * y / height);

    for (let x = 0; x < Math.min(width, values.length); x++) {
      const idx = Math.floor((x / width) * values.length);
      const value = values[idx];

      if (value >= threshold) {
        line += '█';
      } else {
        line += ' ';
      }
    }

    // Add Y-axis label
    const label = threshold.toFixed(1).padStart(6);
    lines.push(`${label} │${line}`);
  }

  // Add X-axis
  lines.push('       ' + '└' + '─'.repeat(Math.min(width, values.length)));

  return lines.join('\n');
}

/**
 * Generate heat map
 */
function generateHeatMap(data, width = 60) {
  const chars = ' ░▒▓█';
  const max = Math.max(...data.flat());

  return data.map(row => {
    return row.map(value => {
      const intensity = Math.floor((value / max) * (chars.length - 1));
      return chars[intensity];
    }).join('');
  }).join('\n');
}

/**
 * Visualizer class for simulation statistics
 */
export class SimulationVisualizer {
  constructor(stats) {
    this.stats = stats;
  }

  /**
   * Print comprehensive summary
   */
  printSummary() {
    const summary = this.stats.getSummary();

    console.log('\n' + '='.repeat(70));
    console.log('SIMULATION SUMMARY');
    console.log('='.repeat(70));
    console.log(`Duration:         ${summary.duration}ms`);
    console.log(`Ticks:            ${summary.ticks}`);
    console.log(`Total Actions:    ${summary.totalActions}`);
    console.log(`  Successful:     ${summary.successfulActions}`);
    console.log(`  Failed:         ${summary.failedActions}`);
    console.log(`Success Rate:     ${summary.successRate}`);
    console.log(`Action Types:     ${summary.uniqueActionTypes}`);
    console.log(`Players:          ${summary.playerCount}`);
    console.log(`Evolution Events: ${summary.evolutionEventCount}`);
    console.log(`Errors:           ${summary.errorCount}`);
    console.log('='.repeat(70));
  }

  /**
   * Show action breakdown chart
   */
  printActionBreakdown() {
    console.log('\n' + '='.repeat(70));
    console.log('ACTION BREAKDOWN');
    console.log('='.repeat(70));

    const actionData = Array.from(this.stats.actionsByType.entries())
      .map(([action, count]) => ({
        label: action,
        value: count
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 15); // Top 15

    console.log(generateBarChart(actionData, 40, true));
    console.log('='.repeat(70));
  }

  /**
   * Show player movement patterns
   */
  printPlayerMovement() {
    console.log('\n' + '='.repeat(70));
    console.log('PLAYER MOVEMENT PATTERNS');
    console.log('='.repeat(70));

    for (const [playerId, path] of this.stats.playerPaths) {
      console.log(`\nPlayer: ${playerId}`);
      console.log(`Total moves: ${path.length}`);

      // Count unique locations
      const uniqueLocations = new Set(path.map(p => p.locationId));
      console.log(`Unique locations visited: ${uniqueLocations.size}`);

      // Show location frequency
      const locationCounts = new Map();
      path.forEach(p => {
        const count = locationCounts.get(p.locationId) || 0;
        locationCounts.set(p.locationId, count + 1);
      });

      const topLocations = Array.from(locationCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      console.log('Top locations:');
      topLocations.forEach(([loc, count]) => {
        console.log(`  ${loc}: ${count} visits`);
      });
    }

    console.log('='.repeat(70));
  }

  /**
   * Show evolution events timeline
   */
  printEvolutionTimeline() {
    console.log('\n' + '='.repeat(70));
    console.log('EVOLUTION EVENTS TIMELINE');
    console.log('='.repeat(70));

    if (this.stats.evolutionEvents.length === 0) {
      console.log('No evolution events occurred.');
      console.log('='.repeat(70));
      return;
    }

    // Group by event type
    const eventsByType = new Map();
    this.stats.evolutionEvents.forEach(event => {
      if (!eventsByType.has(event.eventType)) {
        eventsByType.set(event.eventType, []);
      }
      eventsByType.get(event.eventType).push(event);
    });

    // Show summary
    console.log('\nEvent Type Summary:');
    for (const [type, events] of eventsByType) {
      console.log(`  ${type}: ${events.length} occurrences`);
    }

    // Show timeline (sample if too many)
    console.log('\nTimeline (first 20 events):');
    const sampleEvents = this.stats.evolutionEvents.slice(0, 20);

    sampleEvents.forEach(event => {
      console.log(`  Tick ${event.tick.toString().padStart(4)}: ${event.eventType}`);
    });

    if (this.stats.evolutionEvents.length > 20) {
      console.log(`  ... and ${this.stats.evolutionEvents.length - 20} more events`);
    }

    console.log('='.repeat(70));
  }

  /**
   * Show activity over time graph
   */
  printActivityGraph() {
    console.log('\n' + '='.repeat(70));
    console.log('ACTIVITY OVER TIME');
    console.log('='.repeat(70));

    // Create time buckets
    const bucketCount = 50;
    const buckets = new Array(bucketCount).fill(0);

    // Distribute actions across buckets based on tick
    // We need to reconstruct action timing from the data we have
    // For now, we'll show evolution events over time

    if (this.stats.evolutionEvents.length > 0) {
      const maxTick = Math.max(...this.stats.evolutionEvents.map(e => e.tick));

      this.stats.evolutionEvents.forEach(event => {
        const bucketIdx = Math.floor((event.tick / maxTick) * (bucketCount - 1));
        buckets[bucketIdx]++;
      });

      console.log('Evolution Events per Time Period:\n');
      console.log(generateLineChart(buckets, 10, 60));
    } else {
      console.log('No time-series data available.');
    }

    console.log('='.repeat(70));
  }

  /**
   * Show error report
   */
  printErrorReport() {
    console.log('\n' + '='.repeat(70));
    console.log('ERROR REPORT');
    console.log('='.repeat(70));

    if (this.stats.errors.length === 0) {
      console.log('No errors occurred during simulation. ✓');
      console.log('='.repeat(70));
      return;
    }

    console.log(`\nTotal errors: ${this.stats.errors.length}\n`);

    this.stats.errors.forEach((error, idx) => {
      console.log(`Error ${idx + 1}:`);
      console.log(`  Tick: ${error.tick}`);
      console.log(`  Context: ${error.context}`);
      console.log(`  Message: ${error.error}`);
      if (error.stack) {
        console.log(`  Stack: ${error.stack.split('\n')[0]}`);
      }
      console.log('');
    });

    console.log('='.repeat(70));
  }

  /**
   * Show item interaction analysis
   */
  printItemAnalysis() {
    console.log('\n' + '='.repeat(70));
    console.log('ITEM INTERACTION ANALYSIS');
    console.log('='.repeat(70));

    if (this.stats.itemInteractions.size === 0) {
      console.log('No item interactions recorded.');
      console.log('='.repeat(70));
      return;
    }

    // Analyze interactions
    const actionCounts = new Map();
    let totalInteractions = 0;

    for (const [key, interactions] of this.stats.itemInteractions) {
      totalInteractions += interactions.length;
      interactions.forEach(interaction => {
        const count = actionCounts.get(interaction.action) || 0;
        actionCounts.set(interaction.action, count + 1);
      });
    }

    console.log(`Total item interactions: ${totalInteractions}`);
    console.log(`Unique player-item combinations: ${this.stats.itemInteractions.size}\n`);

    console.log('Interaction type breakdown:');
    for (const [action, count] of actionCounts) {
      const percentage = ((count / totalInteractions) * 100).toFixed(1);
      console.log(`  ${action}: ${count} (${percentage}%)`);
    }

    // Show most popular items
    const itemCounts = new Map();
    for (const [key] of this.stats.itemInteractions) {
      const itemName = key.split(':')[1];
      const count = itemCounts.get(itemName) || 0;
      itemCounts.set(itemName, count + 1);
    }

    if (itemCounts.size > 0) {
      console.log('\nMost interacted items:');
      const topItems = Array.from(itemCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      topItems.forEach(([item, count]) => {
        console.log(`  ${item}: ${count} interactions`);
      });
    }

    console.log('='.repeat(70));
  }

  /**
   * Show performance metrics
   */
  printPerformanceMetrics() {
    console.log('\n' + '='.repeat(70));
    console.log('PERFORMANCE METRICS');
    console.log('='.repeat(70));

    const duration = this.stats.getDuration();
    const ticks = this.stats.tickCount;
    const actions = this.stats.totalActions;

    const msPerTick = ticks > 0 ? (duration / ticks).toFixed(2) : 0;
    const ticksPerSecond = duration > 0 ? ((ticks / duration) * 1000).toFixed(2) : 0;
    const actionsPerSecond = duration > 0 ? ((actions / duration) * 1000).toFixed(2) : 0;
    const actionsPerTick = ticks > 0 ? (actions / ticks).toFixed(2) : 0;

    console.log(`Total duration:       ${duration}ms`);
    console.log(`Time per tick:        ${msPerTick}ms`);
    console.log(`Ticks per second:     ${ticksPerSecond}`);
    console.log(`Actions per second:   ${actionsPerSecond}`);
    console.log(`Actions per tick:     ${actionsPerTick}`);

    console.log('='.repeat(70));
  }

  /**
   * Export data to JSON
   */
  exportJSON(filename) {
    const fs = require('fs');
    const data = this.stats.toJSON();

    try {
      fs.writeFileSync(filename, JSON.stringify(data, null, 2));
      console.log(`\nData exported to: ${filename}`);
      return true;
    } catch (error) {
      console.error(`\nError exporting data: ${error.message}`);
      return false;
    }
  }

  /**
   * Generate full report
   */
  generateFullReport() {
    this.printSummary();
    this.printActionBreakdown();
    this.printPlayerMovement();
    this.printEvolutionTimeline();
    this.printActivityGraph();
    this.printItemAnalysis();
    this.printPerformanceMetrics();
    this.printErrorReport();
  }
}

/**
 * Compare multiple simulation runs
 */
export class SimulationComparer {
  constructor(runs) {
    this.runs = runs; // Array of { name, stats } objects
  }

  /**
   * Print comparison summary
   */
  printComparison() {
    console.log('\n' + '='.repeat(70));
    console.log('SIMULATION COMPARISON');
    console.log('='.repeat(70));

    // Create comparison table
    const metrics = [
      { key: 'ticks', label: 'Ticks' },
      { key: 'totalActions', label: 'Total Actions' },
      { key: 'successRate', label: 'Success Rate' },
      { key: 'playerCount', label: 'Players' },
      { key: 'evolutionEventCount', label: 'Evolution Events' },
      { key: 'errorCount', label: 'Errors' }
    ];

    // Print header
    const nameWidth = 20;
    const valueWidth = 15;
    let header = 'Metric'.padEnd(nameWidth);
    this.runs.forEach(run => {
      header += run.name.padEnd(valueWidth);
    });
    console.log(header);
    console.log('─'.repeat(nameWidth + (valueWidth * this.runs.length)));

    // Print each metric
    metrics.forEach(metric => {
      let row = metric.label.padEnd(nameWidth);
      this.runs.forEach(run => {
        const summary = run.stats.getSummary();
        const value = summary[metric.key];
        row += String(value).padEnd(valueWidth);
      });
      console.log(row);
    });

    console.log('='.repeat(70));
  }

  /**
   * Show performance comparison chart
   */
  printPerformanceComparison() {
    console.log('\n' + '='.repeat(70));
    console.log('PERFORMANCE COMPARISON');
    console.log('='.repeat(70));

    const perfData = this.runs.map(run => ({
      label: run.name,
      value: run.stats.getDuration()
    }));

    console.log('Duration (ms):\n');
    console.log(generateBarChart(perfData, 40, true));

    console.log('='.repeat(70));
  }
}

/**
 * Helper function to create visualizer from stats
 */
export function visualize(stats) {
  return new SimulationVisualizer(stats);
}

/**
 * Helper function to compare multiple runs
 */
export function compare(runs) {
  return new SimulationComparer(runs);
}

// Example usage
export const examples = {
  basicUsage: `
    // After running a simulation:
    import { visualize } from './visualizer.js';

    const stats = await harness.run(100);
    const viz = visualize(stats);
    viz.generateFullReport();
  `,

  comparison: `
    // Compare multiple runs:
    import { compare } from './visualizer.js';

    const runs = [
      { name: 'Run 1', stats: stats1 },
      { name: 'Run 2', stats: stats2 }
    ];

    const comparer = compare(runs);
    comparer.printComparison();
  `,

  export: `
    // Export data for external analysis:
    const viz = visualize(stats);
    viz.exportJSON('simulation-results.json');
  `
};
