import { World, Location } from '../engine/World.js';
import { Item, NPC } from '../engine/Entity.js';

/**
 * Base class for narrative modules
 */
export class Narrative {
  constructor() {
    this.metadata = {
      name: 'Unnamed Narrative',
      description: '',
      version: '1.0.0',
      author: ''
    };
  }

  /**
   * Build and return a populated world
   * Override this in narrative implementations
   */
  buildWorld() {
    throw new Error('buildWorld() must be implemented by narrative');
  }

  /**
   * Optional: Custom command handlers for narrative-specific actions
   */
  registerCustomCommands(actionHandler) {
    // Override in narrative if needed
  }

  /**
   * Optional: Evolution rules specific to this narrative
   */
  getEvolutionRules() {
    return [];
  }
}

/**
 * Narrative loader - loads and initializes narrative modules
 */
export class NarrativeLoader {
  constructor() {
    this.narratives = new Map();
  }

  /**
   * Register a narrative
   */
  register(name, narrative) {
    this.narratives.set(name, narrative);
    console.log(`Registered narrative: ${name}`);
  }

  /**
   * Load a narrative and build its world
   */
  async load(name) {
    const narrative = this.narratives.get(name);

    if (!narrative) {
      throw new Error(`Narrative not found: ${name}`);
    }

    console.log(`Loading narrative: ${narrative.metadata.name}`);
    const world = narrative.buildWorld();

    // Set world metadata from narrative
    world.metadata = {
      ...world.metadata,
      narrative: narrative.metadata
    };

    return { world, narrative };
  }

  /**
   * Get list of available narratives
   */
  list() {
    return Array.from(this.narratives.entries()).map(([name, narrative]) => ({
      name,
      metadata: narrative.metadata
    }));
  }
}

/**
 * Helper functions for building worlds
 */
export class WorldBuilder {
  constructor() {
    this.world = new World();
    this.locationMap = new Map(); // name -> location
  }

  /**
   * Set world metadata
   */
  setMetadata(metadata) {
    this.world.metadata = { ...this.world.metadata, ...metadata };
    return this;
  }

  /**
   * Add a location
   */
  addLocation(id, name, description, options = {}) {
    const location = new Location({
      id,
      name,
      description,
      ...options
    });

    this.world.addLocation(location);
    this.locationMap.set(id, location);

    return this;
  }

  /**
   * Connect two locations
   */
  connect(fromId, direction, toId, bidirectional = true) {
    const from = this.world.getLocation(fromId);
    const to = this.world.getLocation(toId);

    if (!from || !to) {
      throw new Error(`Cannot connect: location not found`);
    }

    from.addExit(direction, toId);

    if (bidirectional) {
      const opposites = {
        north: 'south',
        south: 'north',
        east: 'west',
        west: 'east',
        up: 'down',
        down: 'up',
        northeast: 'southwest',
        northwest: 'southeast',
        southeast: 'northwest',
        southwest: 'northeast'
      };

      const opposite = opposites[direction];
      if (opposite) {
        to.addExit(opposite, fromId);
      }
    }

    return this;
  }

  /**
   * Add an item to a location
   */
  addItem(locationId, itemData) {
    const item = new Item(itemData);
    this.world.addEntity(item, locationId);
    return this;
  }

  /**
   * Add an NPC to a location
   */
  addNPC(locationId, npcData) {
    const npc = new NPC(npcData);
    this.world.addEntity(npc, locationId);
    return this;
  }

  /**
   * Set the starting location
   */
  setStartLocation(locationId) {
    this.world.startLocationId = locationId;
    return this;
  }

  /**
   * Get the built world
   */
  build() {
    if (!this.world.startLocationId && this.world.locations.size > 0) {
      // Default to first location
      this.world.startLocationId = this.world.locations.keys().next().value;
    }

    return this.world;
  }
}
