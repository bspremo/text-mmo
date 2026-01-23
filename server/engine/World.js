import { Entity, Player, Item, NPC } from './Entity.js';

/**
 * Location/Room in the world
 */
export class Location {
  constructor(data = {}) {
    this.id = data.id;
    this.name = data.name || 'Unknown Location';
    this.description = data.description || '';
    this.exits = data.exits || {}; // { direction: locationId }
    this.entities = data.entities || []; // entity IDs present here
    this.properties = data.properties || {};
    this.tags = data.tags || [];
  }

  addExit(direction, locationId) {
    this.exits[direction] = locationId;
  }

  removeExit(direction) {
    delete this.exits[direction];
  }

  addEntity(entityId) {
    if (!this.entities.includes(entityId)) {
      this.entities.push(entityId);
    }
  }

  removeEntity(entityId) {
    const index = this.entities.indexOf(entityId);
    if (index > -1) {
      this.entities.splice(index, 1);
    }
  }

  serialize() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      exits: this.exits,
      entities: this.entities,
      properties: this.properties,
      tags: this.tags
    };
  }

  static deserialize(data) {
    return new Location(data);
  }
}

/**
 * World - manages all locations and entities
 */
export class World {
  constructor() {
    this.locations = new Map();
    this.entities = new Map();
    this.players = new Map();
    this.startLocationId = null;
    this.worldTime = 0;
    this.metadata = {
      name: 'Unnamed World',
      description: '',
      version: '1.0.0',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  /**
   * Add a location to the world
   */
  addLocation(location) {
    this.locations.set(location.id, location);
    if (!this.startLocationId) {
      this.startLocationId = location.id;
    }
  }

  /**
   * Get a location by ID
   */
  getLocation(locationId) {
    return this.locations.get(locationId);
  }

  /**
   * Remove a location
   */
  removeLocation(locationId) {
    this.locations.delete(locationId);
  }

  /**
   * Add an entity to the world
   */
  addEntity(entity, locationId = null) {
    this.entities.set(entity.id, entity);

    if (locationId) {
      const location = this.getLocation(locationId);
      if (location) {
        location.addEntity(entity.id);
        if (entity.locationId !== undefined) {
          entity.locationId = locationId;
        }
      }
    }
  }

  /**
   * Get an entity by ID
   */
  getEntity(entityId) {
    return this.entities.get(entityId);
  }

  /**
   * Remove an entity from the world
   */
  removeEntity(entityId) {
    const entity = this.getEntity(entityId);
    if (entity && entity.locationId) {
      const location = this.getLocation(entity.locationId);
      if (location) {
        location.removeEntity(entityId);
      }
    }
    this.entities.delete(entityId);
  }

  /**
   * Move an entity from one location to another
   */
  moveEntity(entityId, toLocationId) {
    const entity = this.getEntity(entityId);
    if (!entity) return false;

    const toLocation = this.getLocation(toLocationId);
    if (!toLocation) return false;

    // Remove from current location
    if (entity.locationId) {
      const fromLocation = this.getLocation(entity.locationId);
      if (fromLocation) {
        fromLocation.removeEntity(entityId);
      }
    }

    // Add to new location
    toLocation.addEntity(entityId);
    entity.locationId = toLocationId;
    entity.updatedAt = Date.now();

    return true;
  }

  /**
   * Add a player to the world
   */
  addPlayer(player) {
    this.players.set(player.id, player);
    this.addEntity(player, player.locationId || this.startLocationId);
  }

  /**
   * Get a player by ID
   */
  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  /**
   * Remove a player from the world
   */
  removePlayer(playerId) {
    const player = this.getPlayer(playerId);
    if (player) {
      this.removeEntity(playerId);
      this.players.delete(playerId);
    }
  }

  /**
   * Get all players in a location
   */
  getPlayersInLocation(locationId) {
    const location = this.getLocation(locationId);
    if (!location) return [];

    return location.entities
      .map(id => this.getEntity(id))
      .filter(entity => entity && entity.type === 'player');
  }

  /**
   * Get all entities in a location by type
   */
  getEntitiesInLocation(locationId, type = null) {
    const location = this.getLocation(locationId);
    if (!location) return [];

    let entities = location.entities.map(id => this.getEntity(id)).filter(e => e);

    if (type) {
      entities = entities.filter(e => e.type === type);
    }

    return entities;
  }

  /**
   * Advance world time
   */
  tick(deltaTime = 1) {
    this.worldTime += deltaTime;
    this.metadata.updatedAt = Date.now();
  }

  /**
   * Serialize world for storage
   */
  serialize() {
    return {
      metadata: this.metadata,
      worldTime: this.worldTime,
      startLocationId: this.startLocationId,
      locations: Array.from(this.locations.values()).map(loc => loc.serialize()),
      entities: Array.from(this.entities.values()).map(entity => entity.serialize()),
      players: Array.from(this.players.values()).map(player => player.serialize())
    };
  }

  /**
   * Deserialize world from storage
   */
  static deserialize(data) {
    const world = new World();
    world.metadata = data.metadata;
    world.worldTime = data.worldTime;
    world.startLocationId = data.startLocationId;

    // Load locations
    data.locations.forEach(locData => {
      world.addLocation(Location.deserialize(locData));
    });

    // Load entities
    data.entities.forEach(entityData => {
      let entity;
      switch (entityData.type) {
        case 'player':
          entity = Player.deserialize(entityData);
          break;
        case 'item':
          entity = Item.deserialize(entityData);
          break;
        case 'npc':
          entity = NPC.deserialize(entityData);
          break;
        default:
          entity = Entity.deserialize(entityData);
      }
      world.entities.set(entity.id, entity);
    });

    // Load players
    data.players.forEach(playerData => {
      const player = Player.deserialize(playerData);
      world.players.set(player.id, player);
    });

    return world;
  }
}
