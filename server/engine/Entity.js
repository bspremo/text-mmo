import { v4 as uuidv4 } from 'uuid';

/**
 * Base Entity class - represents anything in the game world
 * (players, NPCs, items, etc.)
 */
export class Entity {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.type = data.type || 'entity';
    this.name = data.name || 'Unknown';
    this.description = data.description || '';
    this.properties = data.properties || {};
    this.tags = data.tags || [];
    this.createdAt = data.createdAt || Date.now();
    this.updatedAt = data.updatedAt || Date.now();
  }

  /**
   * Check if entity has a specific tag
   */
  hasTag(tag) {
    return this.tags.includes(tag);
  }

  /**
   * Add a tag to the entity
   */
  addTag(tag) {
    if (!this.hasTag(tag)) {
      this.tags.push(tag);
      this.updatedAt = Date.now();
    }
  }

  /**
   * Remove a tag from the entity
   */
  removeTag(tag) {
    const index = this.tags.indexOf(tag);
    if (index > -1) {
      this.tags.splice(index, 1);
      this.updatedAt = Date.now();
    }
  }

  /**
   * Get a property value
   */
  getProperty(key, defaultValue = null) {
    return this.properties[key] !== undefined ? this.properties[key] : defaultValue;
  }

  /**
   * Set a property value
   */
  setProperty(key, value) {
    this.properties[key] = value;
    this.updatedAt = Date.now();
  }

  /**
   * Serialize entity for storage or transmission
   */
  serialize() {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      description: this.description,
      properties: this.properties,
      tags: this.tags,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  /**
   * Create entity from serialized data
   */
  static deserialize(data) {
    return new Entity(data);
  }
}

/**
 * Player entity - represents a connected player
 */
export class Player extends Entity {
  constructor(data = {}) {
    super(data);
    this.type = 'player';
    this.locationId = data.locationId || null;
    this.inventory = data.inventory || [];
    this.stats = data.stats || {
      health: 100,
      maxHealth: 100,
      level: 1,
      experience: 0
    };
  }

  /**
   * Add item to inventory
   */
  addToInventory(itemId) {
    this.inventory.push(itemId);
    this.updatedAt = Date.now();
  }

  /**
   * Remove item from inventory
   */
  removeFromInventory(itemId) {
    const index = this.inventory.indexOf(itemId);
    if (index > -1) {
      this.inventory.splice(index, 1);
      this.updatedAt = Date.now();
      return true;
    }
    return false;
  }

  /**
   * Check if player has item
   */
  hasItem(itemId) {
    return this.inventory.includes(itemId);
  }

  serialize() {
    return {
      ...super.serialize(),
      locationId: this.locationId,
      inventory: this.inventory,
      stats: this.stats
    };
  }

  static deserialize(data) {
    return new Player(data);
  }
}

/**
 * Item entity - represents an item that can be picked up
 */
export class Item extends Entity {
  constructor(data = {}) {
    super(data);
    this.type = 'item';
    this.locationId = data.locationId || null;
    this.isPortable = data.isPortable !== undefined ? data.isPortable : true;
    this.useEffect = data.useEffect || null;
  }

  serialize() {
    return {
      ...super.serialize(),
      locationId: this.locationId,
      isPortable: this.isPortable,
      useEffect: this.useEffect
    };
  }

  static deserialize(data) {
    return new Item(data);
  }
}

/**
 * NPC entity - represents a non-player character
 */
export class NPC extends Entity {
  constructor(data = {}) {
    super(data);
    this.type = 'npc';
    this.locationId = data.locationId || null;
    this.dialogue = data.dialogue || [];
    this.behavior = data.behavior || 'static';
  }

  serialize() {
    return {
      ...super.serialize(),
      locationId: this.locationId,
      dialogue: this.dialogue,
      behavior: this.behavior
    };
  }

  static deserialize(data) {
    return new NPC(data);
  }
}
