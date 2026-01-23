# Text-Based MMO - Design Document

## Overview

This is a **narrative-agnostic text-based MMO engine** designed to support persistent, evolving worlds with multiplayer interaction. The core philosophy is to separate the game engine from the narrative content, allowing different stories (fantasy, sci-fi, horror, etc.) to be easily swapped without changing the underlying mechanics.

## Core Design Principles

### 1. Narrative Agnosticism
The engine should know nothing about whether it's running a fantasy world or a space station. All story-specific content (locations, items, NPCs, flavor text) lives in pluggable "narrative modules."

**Why?** This allows:
- Easy creation of completely different game worlds
- Rapid prototyping of new narratives
- Community-created content
- A/B testing different story approaches

### 2. Persistent World
Everything that happens in the world is saved and persists between server restarts. Player actions have lasting consequences.

**Why?** This creates:
- A sense of permanence and investment
- Emergent gameplay from accumulated player actions
- Historical record of world events
- Ability to "rewind" or analyze world state

### 3. Dynamic Evolution
The world changes over time based on:
- Player actions (resource depletion, building, destruction)
- Time-based events (day/night, seasons, scheduled events)
- Emergent behaviors (NPC reactions, environmental changes)
- Population dynamics (world responds to player activity)

**Why?** This ensures:
- World feels alive even when players aren't actively changing things
- Encourages players to return to see what's changed
- Creates dynamic storytelling opportunities
- Prevents world from becoming static/stale

### 4. Real Multiplayer
Not single-player with chat, but true shared-world experience where players:
- See each other's actions in real-time
- Can interact with the same objects
- Affect each other's experiences
- Create emergent social gameplay

## Architecture

### Layer 1: Core Engine (Narrative-Agnostic)

#### Entity System
Everything in the world is an Entity:
- **Base Entity**: ID, name, description, properties, tags
- **Player**: Entity + location, inventory, stats
- **Item**: Entity + portability, effects, location
- **NPC**: Entity + dialogue, behavior patterns, location

**Design Decision**: Using a property bag (`properties` object) allows narrative-specific data without changing core classes. For example, a sci-fi narrative might add `properties.oxygenLevel` to locations without modifying the Location class.

#### World System
- **Location/Room**: Represents a place in the world
  - Exits (connections to other locations)
  - Entities present (players, items, NPCs)
  - Properties (narrative can use for time of day, weather, etc.)

- **World**: Container for everything
  - Manages all locations and entities
  - Tracks world time (for evolution)
  - Handles entity movement between locations

**Design Decision**: World time is abstract (just a counter) so narratives can interpret it however they want (minutes, hours, days, etc.)

#### Action System
- Command parser: Interprets player input
- Command handlers: Execute game actions
- Result system: Returns success/failure + messages + broadcast events

**Design Decision**: Commands return structured results including both private (to player) and broadcast (to room) messages, enabling proper multiplayer feedback.

#### Evolution System
Rules-based system for world changes:
- **Evolution Rules**: Trigger conditions + Effects
- **Evolution Engine**: Evaluates rules each tick
- **Event Logging**: Records what changed and why

**Design Decision**: Rules are composable and reusable. Common patterns (time-based, threshold-based, random) are pre-built but custom rules can be added.

### Layer 2: Persistence (Database)

Using SQLite for simplicity, but designed to be swappable:

- **world_state**: Current snapshot of entire world
- **world_history**: Event log of all changes
- **player_data**: Persistent player characters (optional)

**Design Decision**: Store world as JSON blob for flexibility. This isn't the most efficient, but allows the schema to evolve without migrations and makes debugging easier.

### Layer 3: Network (Multiplayer)

WebSocket-based server:
- Real-time bidirectional communication
- Connection management (login, disconnect, reconnect)
- Message routing (player commands → world → broadcasts)

**Design Decision**: WebSocket over HTTP polling because:
- Lower latency for multiplayer feel
- Less server load
- Native browser support for future web client

### Layer 4: Narrative (Content)

Pluggable modules that define:
- World structure (locations, connections)
- Items and NPCs
- Custom commands (narrative-specific actions)
- Evolution rules (how this world changes)

**Design Decision**: Narratives are JavaScript modules, not data files, because:
- Full programmatic control over world building
- Can include complex logic for evolution rules
- Easy to version control and collaborate on
- No custom DSL to learn

## Key Features Breakdown

### Multiplayer Features

1. **Shared World State**
   - All players see the same world
   - Changes are immediately visible to everyone
   - No sharding or instancing (for now)

2. **Real-time Communication**
   - See other players enter/leave rooms
   - See other players' actions (take items, say things, emote)
   - Location-based "broadcasting" (only players in same room see actions)

3. **Social Commands**
   - Say (speak to room)
   - Emote (describe action)
   - Who (see online players)

### Evolution Features

1. **Time-Based Changes**
   - Day/night cycles
   - Seasonal changes
   - Scheduled events
   - NPC routines

2. **Player-Driven Changes**
   - Resource depletion (too many players harvesting herbs → area depleted)
   - Construction/destruction (if narrative supports it)
   - Reputation/faction systems (if narrative implements them)

3. **Emergent Changes**
   - Population thresholds (world responds to how many players online)
   - Random events (wandering merchants, storms, discoveries)
   - Cascading effects (one change triggers others)

### Persistence Features

1. **World State**
   - Complete world snapshot saved periodically
   - Can restore to any saved state
   - Survives server crashes/restarts

2. **History Log**
   - Every evolution event recorded
   - Who did what, when
   - Enables "world archaeology" - analyzing how world changed over time

3. **Optional Player Persistence**
   - Players can be temporary (guest) or persistent (registered)
   - Persistent players keep inventory/stats between sessions

## Technical Decisions & Trade-offs

### Why Node.js?
- Excellent async/event-driven model for multiplayer
- WebSocket support is mature
- JavaScript allows same language for server and (future) web client
- Rich ecosystem for database, networking, etc.

**Trade-off**: Not as fast as Go or Rust, but performance unlikely to be bottleneck for text game.

### Why SQLite?
- Zero configuration
- Single file database (easy backup/deploy)
- Good enough for 100s of concurrent players
- Can upgrade to PostgreSQL later if needed

**Trade-off**: No built-in replication, but for a single-server game this is fine.

### Why WebSocket?
- Real-time bidirectional communication
- Lower latency than HTTP polling
- Industry standard with good library support

**Trade-off**: Requires persistent connection (more server resources per player), but enables true real-time multiplayer feel.

### Why JSON for world storage?
- Human readable (can debug by opening database)
- Schema flexibility (world structure can evolve)
- Easy serialization/deserialization

**Trade-off**: Less efficient than binary or relational, but easier to work with and debug.

## Example Narrative: Fantasy World

To demonstrate the system, I've designed a fantasy narrative with:

### Locations (8 rooms)
1. **Town Square** (starting point) - Safe social hub
2. **Tavern** - Social space, quest givers
3. **Forest Entrance** - Gateway to adventure
4. **Deep Forest** - Resource gathering, danger
5. **Crystal Cave** - Magical location with unique resources
6. **Mountain Path** - Connects town to tower
7. **Ancient Ruins** - Puzzle/exploration area
8. **Wizard's Tower** - End-game content

### Items
- **Rusty Key** (tavern) - Quest item
- **Healing Herb** (forest) - Consumable resource
- **Crystal Shard** (cave) - Valuable/magical
- **Ancient Tome** (ruins) - Knowledge/lore
- **Wooden Sword** (town) - Basic equipment
- **Staff of Power** (tower) - Powerful artifact (non-portable)

### NPCs
- **Innkeeper Martha** - Quest giver, lore dispenser
- **Guard Captain** - Authority figure, warnings
- **Mysterious Stranger** - Wandering, cryptic hints
- **Ancient Guardian** - Protector of ruins

### Evolution Examples
1. **Day/Night Cycle** - World alternates every 20 ticks
2. **Herb Respawn** - Healing herbs regrow every 50 ticks if depleted
3. **Stranger Movement** - Mysterious stranger wanders forest every 15 ticks
4. **Random Merchant** - 5% chance per tick merchant appears in town

### Custom Command
- **Meditate** - Special action in crystal cave

## Extensibility Points

The system is designed to be extended in these ways:

### 1. New Narratives
Create a new class extending `Narrative`:
```javascript
class SpaceStationNarrative extends Narrative {
  buildWorld() { ... }
  getEvolutionRules() { ... }
  registerCustomCommands() { ... }
}
```

### 2. New Commands
Add to ActionHandler or per-narrative:
```javascript
actionHandler.registerCommand('hack', cmdHack, ['h']);
```

### 3. New Evolution Rules
Use built-in templates or create custom:
```javascript
EvolutionRules.timeBased('meteor_strike', ...);
// or
new EvolutionRule({ trigger: ..., effect: ... });
```

### 4. New Entity Types
Extend base Entity class:
```javascript
class Vehicle extends Entity { ... }
class Building extends Entity { ... }
```

## Future Considerations

### Not Included (But Designed For)

1. **Combat System** - Framework exists (stats, items), but no combat mechanics yet
2. **Quests** - Could track as world properties + evolution rules
3. **Economy** - Could add currency property to players
4. **Crafting** - Could implement as commands that create/transform items
5. **Skills/Progression** - Player stats exist, just need XP/leveling logic
6. **Authentication** - Currently anyone can join with any name
7. **Admin Commands** - No moderation tools yet
8. **Web Client** - Currently terminal only

### Potential Scaling Issues

**Current Limits:**
- Single server (no clustering)
- All state in memory + periodic saves (not transactional)
- No sharding (all players in one world instance)

**When to worry:**
- 100+ simultaneous players (WebSocket limits)
- Very large worlds (memory usage)
- High evolution rule complexity (CPU usage)

**Solutions for later:**
- Move to PostgreSQL with connection pooling
- Implement world sharding/instances
- Optimize hot paths (entity lookup, location queries)
- Add Redis for real-time state, DB for persistence

## Success Metrics

How do we know this design is working?

1. **Narrative Agnosticism Test**: Can we create a completely different genre (sci-fi) in under 200 lines of code?
2. **Persistence Test**: Does world survive server restart with no data loss?
3. **Multiplayer Test**: Do 5+ players see each other's actions in real-time?
4. **Evolution Test**: Does world change meaningfully over time without player input?
5. **Performance Test**: Can server handle 50 simultaneous players with <100ms response time?

## Open Questions

These are design decisions that could go either way:

1. **Player Accounts**: Should we require accounts or allow anonymous play?
   - Pro accounts: Persistence, moderation, progression
   - Pro anonymous: Lower barrier, more casual

2. **Command Syntax**: Strict MUD-style or natural language parsing?
   - Current: Strict ("take herb" not "pick up the healing herb")
   - Could add: Fuzzy matching, synonyms, natural language

3. **World Size**: Many small rooms or fewer large areas?
   - Current: Traditional MUD approach (small rooms)
   - Alternative: Larger "zones" with sub-areas

4. **Real-time vs Turn-based**: Currently fully real-time
   - Could add: Turn-based combat, action points, cooldowns

5. **PvP**: Should players be able to affect each other?
   - Current: No combat implemented
   - Could add: PvP flags, faction warfare, stealing

6. **Permadeath**: Should world changes be reversible?
   - Current: Everything is logged but not easily undone
   - Could add: Rollback system, "undo" for admins

## Conclusion

This design creates a **flexible, extensible foundation** for text-based multiplayer games while keeping the core engine clean and narrative-agnostic. The pluggable narrative system means we can experiment with different genres and mechanics without rewriting the engine.

Key innovations:
- True multiplayer with real-time interaction
- Dynamic world that evolves based on time and player actions
- Clean separation between engine and content
- Full persistence and event history

The fantasy narrative is just a demonstration - the real power is in how easily new worlds can be created and how the evolution system allows for emergent gameplay.
