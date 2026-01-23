/**
 * World evolution system - handles how the world changes over time
 */

export class EvolutionRule {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.trigger = config.trigger; // Function: (world, context) => boolean
    this.effect = config.effect; // Function: (world, context) => void
    this.cooldown = config.cooldown || 0; // Minimum time between triggers
    this.lastTriggered = 0;
  }

  /**
   * Check if rule should trigger
   */
  shouldTrigger(world, context) {
    const timeSinceLastTrigger = world.worldTime - this.lastTriggered;
    if (timeSinceLastTrigger < this.cooldown) {
      return false;
    }

    return this.trigger(world, context);
  }

  /**
   * Execute the rule's effect
   */
  execute(world, context) {
    this.effect(world, context);
    this.lastTriggered = world.worldTime;
  }
}

/**
 * Evolution engine - manages and applies evolution rules
 */
export class EvolutionEngine {
  constructor(world, database) {
    this.world = world;
    this.database = database;
    this.rules = [];
    this.tickInterval = 60000; // Default: 1 minute
    this.isRunning = false;
    this.intervalId = null;
  }

  /**
   * Add an evolution rule
   */
  addRule(rule) {
    this.rules.push(rule);
  }

  /**
   * Remove a rule
   */
  removeRule(ruleId) {
    this.rules = this.rules.filter(r => r.id !== ruleId);
  }

  /**
   * Start the evolution loop
   */
  start() {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.intervalId = setInterval(() => {
      this.tick();
    }, this.tickInterval);

    console.log('Evolution engine started');
  }

  /**
   * Stop the evolution loop
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('Evolution engine stopped');
  }

  /**
   * Execute one evolution tick
   */
  tick() {
    // Advance world time
    this.world.tick(1);

    const context = {
      time: this.world.worldTime,
      timestamp: Date.now()
    };

    // Check and execute rules
    for (const rule of this.rules) {
      try {
        if (rule.shouldTrigger(this.world, context)) {
          console.log(`Executing evolution rule: ${rule.name}`);
          rule.execute(this.world, context);

          // Log the event
          this.database.logEvent('evolution', {
            ruleId: rule.id,
            ruleName: rule.name,
            description: rule.description
          }, this.world.worldTime);
        }
      } catch (error) {
        console.error(`Error executing evolution rule ${rule.name}:`, error);
      }
    }
  }

  /**
   * Manually trigger evolution (useful for testing)
   */
  manualTick() {
    this.tick();
  }
}

/**
 * Pre-built evolution rule templates
 */
export class EvolutionRules {
  /**
   * Time-based rule - triggers at specific world times
   */
  static timeBased(id, name, description, interval, effect) {
    return new EvolutionRule({
      id,
      name,
      description,
      trigger: (world) => world.worldTime % interval === 0,
      effect,
      cooldown: interval
    });
  }

  /**
   * Player action counter - triggers after N actions
   */
  static actionThreshold(id, name, description, threshold, effect) {
    let actionCount = 0;

    return new EvolutionRule({
      id,
      name,
      description,
      trigger: () => {
        actionCount++;
        if (actionCount >= threshold) {
          actionCount = 0;
          return true;
        }
        return false;
      },
      effect
    });
  }

  /**
   * Population-based - triggers when player count reaches threshold
   */
  static populationThreshold(id, name, description, threshold, effect) {
    return new EvolutionRule({
      id,
      name,
      description,
      trigger: (world) => world.players.size >= threshold,
      effect,
      cooldown: 10 // Only check every 10 ticks
    });
  }

  /**
   * Random event - has a chance to trigger each tick
   */
  static randomEvent(id, name, description, probability, effect) {
    return new EvolutionRule({
      id,
      name,
      description,
      trigger: () => Math.random() < probability,
      effect,
      cooldown: 5 // Minimum 5 ticks between random events
    });
  }

  /**
   * Resource depletion - items disappear when taken too much
   */
  static resourceDepletion(id, name, description, locationId, itemTag, depletionThreshold) {
    let takeCount = 0;

    return new EvolutionRule({
      id,
      name,
      description,
      trigger: () => takeCount >= depletionThreshold,
      effect: (world) => {
        const location = world.getLocation(locationId);
        if (!location) return;

        // Remove items with the tag
        const items = world.getEntitiesInLocation(locationId, 'item')
          .filter(item => item.hasTag(itemTag));

        items.forEach(item => {
          location.removeEntity(item.id);
          world.removeEntity(item.id);
        });

        // Update location description
        location.properties.depleted = true;
        location.description += ' The area has been depleted of resources.';

        takeCount = 0;
      }
    });
  }

  /**
   * Seasonal change - world changes appearance based on time
   */
  static seasonalChange(id, name, description, seasonLength, seasons) {
    return new EvolutionRule({
      id,
      name,
      description,
      trigger: (world) => world.worldTime % seasonLength === 0,
      effect: (world) => {
        const seasonIndex = Math.floor(world.worldTime / seasonLength) % seasons.length;
        const season = seasons[seasonIndex];

        // Apply seasonal changes to all locations
        world.locations.forEach(location => {
          location.properties.season = season.name;
          // Narratives can use this to modify descriptions
        });

        console.log(`Season changed to: ${season.name}`);
      },
      cooldown: seasonLength
    });
  }

  /**
   * NPC migration - NPCs move between locations
   */
  static npcMigration(id, name, description, npcId, migrationPattern) {
    let patternIndex = 0;

    return new EvolutionRule({
      id,
      name,
      description,
      trigger: (world) => world.worldTime % 10 === 0, // Every 10 ticks
      effect: (world) => {
        const npc = world.getEntity(npcId);
        if (!npc) return;

        const targetLocationId = migrationPattern[patternIndex];
        world.moveEntity(npcId, targetLocationId);

        patternIndex = (patternIndex + 1) % migrationPattern.length;

        console.log(`${npc.name} migrated to ${world.getLocation(targetLocationId)?.name}`);
      },
      cooldown: 10
    });
  }

  /**
   * Dynamic spawn - spawn items or NPCs based on conditions
   */
  static dynamicSpawn(id, name, description, condition, spawnFn) {
    return new EvolutionRule({
      id,
      name,
      description,
      trigger: condition,
      effect: spawnFn,
      cooldown: 5
    });
  }
}
