/**
 * Action system - handles command parsing and execution
 */

export class ActionResult {
  constructor(success, message, data = {}) {
    this.success = success;
    this.message = message;
    this.data = data;
    this.broadcast = data.broadcast || null; // Message to broadcast to other players
  }
}

export class ActionHandler {
  constructor(world) {
    this.world = world;
    this.commands = new Map();
    this.registerDefaultCommands();
  }

  /**
   * Register a command handler
   */
  registerCommand(name, handler, aliases = []) {
    this.commands.set(name.toLowerCase(), handler);
    aliases.forEach(alias => {
      this.commands.set(alias.toLowerCase(), handler);
    });
  }

  /**
   * Parse and execute a command
   */
  async executeCommand(playerId, input) {
    const player = this.world.getPlayer(playerId);
    if (!player) {
      return new ActionResult(false, 'Player not found');
    }

    // Parse input
    const parts = input.trim().split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    // Find and execute command
    const handler = this.commands.get(command);
    if (!handler) {
      return new ActionResult(false, `Unknown command: ${command}. Type 'help' for available commands.`);
    }

    try {
      return await handler.call(this, player, args, input);
    } catch (error) {
      console.error(`Error executing command ${command}:`, error);
      return new ActionResult(false, 'An error occurred while executing that command.');
    }
  }

  /**
   * Register default commands
   */
  registerDefaultCommands() {
    // Look command
    this.registerCommand('look', this.cmdLook, ['l']);

    // Movement commands
    this.registerCommand('go', this.cmdGo, ['move']);
    this.registerCommand('north', (player) => this.cmdGo(player, ['north']), ['n']);
    this.registerCommand('south', (player) => this.cmdGo(player, ['south']), ['s']);
    this.registerCommand('east', (player) => this.cmdGo(player, ['east']), ['e']);
    this.registerCommand('west', (player) => this.cmdGo(player, ['west']), ['w']);
    this.registerCommand('up', (player) => this.cmdGo(player, ['up']), ['u']);
    this.registerCommand('down', (player) => this.cmdGo(player, ['down']), ['d']);

    // Interaction commands
    this.registerCommand('take', this.cmdTake, ['get', 'pick']);
    this.registerCommand('drop', this.cmdDrop);
    this.registerCommand('inventory', this.cmdInventory, ['inv', 'i']);
    this.registerCommand('examine', this.cmdExamine, ['ex', 'inspect']);

    // Communication
    this.registerCommand('say', this.cmdSay);
    this.registerCommand('emote', this.cmdEmote, ['me']);

    // Meta commands
    this.registerCommand('help', this.cmdHelp);
    this.registerCommand('who', this.cmdWho);
  }

  /**
   * Look at current location
   */
  cmdLook(player) {
    const location = this.world.getLocation(player.locationId);
    if (!location) {
      return new ActionResult(false, 'You are nowhere.');
    }

    let output = `\n${location.name}\n`;
    output += `${location.description}\n\n`;

    // Show exits
    const exits = Object.keys(location.exits);
    if (exits.length > 0) {
      output += `Exits: ${exits.join(', ')}\n`;
    } else {
      output += `No obvious exits.\n`;
    }

    // Show other players
    const otherPlayers = this.world.getPlayersInLocation(player.locationId)
      .filter(p => p.id !== player.id);
    if (otherPlayers.length > 0) {
      output += `\nPlayers here: ${otherPlayers.map(p => p.name).join(', ')}\n`;
    }

    // Show items
    const items = this.world.getEntitiesInLocation(player.locationId, 'item');
    if (items.length > 0) {
      output += `\nYou see: ${items.map(i => i.name).join(', ')}\n`;
    }

    // Show NPCs
    const npcs = this.world.getEntitiesInLocation(player.locationId, 'npc');
    if (npcs.length > 0) {
      output += `\nAlso here: ${npcs.map(n => n.name).join(', ')}\n`;
    }

    return new ActionResult(true, output);
  }

  /**
   * Move in a direction
   */
  cmdGo(player, args) {
    if (args.length === 0) {
      return new ActionResult(false, 'Go where? Specify a direction.');
    }

    const direction = args[0].toLowerCase();
    const location = this.world.getLocation(player.locationId);

    if (!location) {
      return new ActionResult(false, 'You are nowhere.');
    }

    const targetLocationId = location.exits[direction];
    if (!targetLocationId) {
      return new ActionResult(false, `You can't go ${direction} from here.`);
    }

    const targetLocation = this.world.getLocation(targetLocationId);
    if (!targetLocation) {
      return new ActionResult(false, 'That exit leads nowhere.');
    }

    // Move the player
    this.world.moveEntity(player.id, targetLocationId);

    // Broadcast to old location
    const departMessage = `${player.name} leaves ${direction}.`;

    // Get description of new location
    const arriveMessage = `${player.name} arrives.`;

    return new ActionResult(true, `You go ${direction}.\n`, {
      broadcast: { oldLocation: player.locationId, message: departMessage },
      newLocationBroadcast: { location: targetLocationId, message: arriveMessage }
    });
  }

  /**
   * Take an item
   */
  cmdTake(player, args) {
    if (args.length === 0) {
      return new ActionResult(false, 'Take what?');
    }

    const itemName = args.join(' ').toLowerCase();
    const items = this.world.getEntitiesInLocation(player.locationId, 'item');
    const item = items.find(i => i.name.toLowerCase().includes(itemName));

    if (!item) {
      return new ActionResult(false, `You don't see a ${itemName} here.`);
    }

    if (!item.isPortable) {
      return new ActionResult(false, `You can't take ${item.name}.`);
    }

    // Remove from location and add to inventory
    const location = this.world.getLocation(player.locationId);
    location.removeEntity(item.id);
    item.locationId = null;
    player.addToInventory(item.id);

    return new ActionResult(true, `You take ${item.name}.`, {
      broadcast: `${player.name} takes ${item.name}.`
    });
  }

  /**
   * Drop an item
   */
  cmdDrop(player, args) {
    if (args.length === 0) {
      return new ActionResult(false, 'Drop what?');
    }

    const itemName = args.join(' ').toLowerCase();
    const itemId = player.inventory.find(id => {
      const item = this.world.getEntity(id);
      return item && item.name.toLowerCase().includes(itemName);
    });

    if (!itemId) {
      return new ActionResult(false, `You don't have a ${itemName}.`);
    }

    const item = this.world.getEntity(itemId);
    player.removeFromInventory(itemId);

    const location = this.world.getLocation(player.locationId);
    location.addEntity(itemId);
    item.locationId = player.locationId;

    return new ActionResult(true, `You drop ${item.name}.`, {
      broadcast: `${player.name} drops ${item.name}.`
    });
  }

  /**
   * Show inventory
   */
  cmdInventory(player) {
    if (player.inventory.length === 0) {
      return new ActionResult(true, 'You are carrying nothing.');
    }

    const items = player.inventory
      .map(id => this.world.getEntity(id))
      .filter(item => item)
      .map(item => item.name);

    return new ActionResult(true, `You are carrying:\n  ${items.join('\n  ')}`);
  }

  /**
   * Examine something
   */
  cmdExamine(player, args) {
    if (args.length === 0) {
      return new ActionResult(false, 'Examine what?');
    }

    const targetName = args.join(' ').toLowerCase();

    // Check inventory first
    const invItemId = player.inventory.find(id => {
      const item = this.world.getEntity(id);
      return item && item.name.toLowerCase().includes(targetName);
    });

    if (invItemId) {
      const item = this.world.getEntity(invItemId);
      return new ActionResult(true, `${item.name}\n${item.description}`);
    }

    // Check location
    const entities = this.world.getEntitiesInLocation(player.locationId);
    const entity = entities.find(e => e.name.toLowerCase().includes(targetName));

    if (entity) {
      return new ActionResult(true, `${entity.name}\n${entity.description}`);
    }

    return new ActionResult(false, `You don't see a ${targetName} here.`);
  }

  /**
   * Say something to others in the room
   */
  cmdSay(player, args) {
    if (args.length === 0) {
      return new ActionResult(false, 'Say what?');
    }

    const message = args.join(' ');
    return new ActionResult(true, `You say: ${message}`, {
      broadcast: `${player.name} says: ${message}`
    });
  }

  /**
   * Emote/action
   */
  cmdEmote(player, args) {
    if (args.length === 0) {
      return new ActionResult(false, 'Emote what?');
    }

    const action = args.join(' ');
    const message = `${player.name} ${action}`;
    return new ActionResult(true, message, { broadcast: message });
  }

  /**
   * Show help
   */
  cmdHelp() {
    const help = `
Available Commands:
  look (l)          - Look at your surroundings
  go <direction>    - Move in a direction (north, south, east, west, up, down)
  n, s, e, w, u, d  - Quick movement
  take <item>       - Pick up an item
  drop <item>       - Drop an item
  inventory (i)     - Show your inventory
  examine <target>  - Examine something closely
  say <message>     - Say something to others
  emote <action>    - Perform an action
  who               - See who's online
  help              - Show this help message
`;
    return new ActionResult(true, help);
  }

  /**
   * Show online players
   */
  cmdWho() {
    const players = Array.from(this.world.players.values());
    if (players.length === 0) {
      return new ActionResult(true, 'No players online.');
    }

    const list = players.map(p => `  ${p.name} - ${this.world.getLocation(p.locationId)?.name || 'Unknown'}`).join('\n');
    return new ActionResult(true, `Players online (${players.length}):\n${list}`);
  }
}
