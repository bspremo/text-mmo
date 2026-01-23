# How to Play the Text-MMO

## Quick Start

The server is running on **localhost:8080**

### Option 1: Use the Built-in Client (Recommended)

Open a new terminal and run:

```bash
cd /Users/bspremo-personal/Documents/Claude/text-mmo
npm run client
```

### Option 2: Use Telnet

```bash
telnet localhost 8080
```

### Option 3: Use Netcat

```bash
nc localhost 8080
```

### Option 4: Use WebSocket Client

```bash
wscat -c ws://localhost:8080
```

(Install wscat first: `npm install -g wscat`)

---

## Commands

Once connected, try these commands:

### Movement
- `look` or `l` - Look around your current location
- `north`, `south`, `east`, `west`, `up`, `down` (or `n`, `s`, `e`, `w`, `u`, `d`)
- `go <direction>` - Move in a direction

### Items
- `take <item>` or `get <item>` - Pick up an item
- `drop <item>` - Drop an item from your inventory
- `inventory` or `inv` or `i` - Check your inventory
- `examine <item>` or `ex <item>` - Examine something closely

### Social
- `say <message>` - Say something to everyone in the room
- `emote <action>` or `me <action>` - Perform an action (e.g., `emote waves`)
- `who` - See who's online

### Special (Fantasy Narrative Only)
- `meditate` - Meditate in the Crystal Cave for clarity

### Meta
- `help` - Show available commands

---

## The World

You start in **Town Square** of The Forgotten Realm, a fantasy world with:

### Locations
1. **Town Square** - The bustling center
2. **The Prancing Pony Tavern** - Cozy gathering place
3. **Forest Entrance** - Edge of the ancient forest
4. **Deep Forest** - Mysterious woodland (healing herbs here!)
5. **Crystal Cave** - Glowing crystals with magical energy
6. **Mountain Path** - Winding path upward
7. **Ancient Ruins** - Crumbling structures from the past
8. **Wizard's Tower** - Magical tower in the clouds

### NPCs You'll Meet
- **Innkeeper Martha** (Tavern) - Knows all the local gossip
- **Guard Captain** (Town Square) - Stern but helpful
- **Mysterious Stranger** (Forest) - Wanders mysteriously
- **Ancient Guardian** (Ancient Ruins) - Protects the ruins

### Items to Find
- Wooden Sword (Town Square)
- Rusty Key (Tavern)
- Healing Herbs (Deep Forest - respawn every 50 ticks!)
- Crystal Shard (Crystal Cave)
- Ancient Tome (Ancient Ruins)
- Staff of Power (Wizard's Tower - can't be taken!)

---

## Living World Features

The world evolves while you play:

### Day/Night Cycle
- Changes every 20 ticks
- You'll see "Time changed to day/night" messages

### Resource Respawn
- Healing herbs regrow in the Deep Forest every 50 ticks

### Wandering NPCs
- The Mysterious Stranger wanders through the forest every 15 ticks

### Random Events
- Wandering Merchant appears in Town Square occasionally

---

## Example Session

```
> look
Town Square
A bustling town square with a fountain at its center. Merchants call out their wares...
Exits: north, east, west

You see: Wooden Sword

Also here: Guard Captain

> take wooden sword
You take Wooden Sword.

> north
You go north.

The Prancing Pony Tavern
A cozy tavern filled with the scent of roasted meat and ale...

> say Hello everyone!
You say: Hello everyone!

> inventory
You are carrying:
  Wooden Sword

> help
[Shows all available commands]
```

---

## Tips

1. **Explore Everything** - All 8 locations are connected
2. **Collect Herbs** - They're valuable and respawn
3. **Talk to NPCs** - They have interesting dialogue
4. **Visit the Wizard's Tower** - It's at the end of a challenging path
5. **Try the Crystal Cave** - Meditate there for something special

---

## Server Management

### Check Server Status
```bash
ps aux | grep "node server/index.js"
```

### View Server Logs
```bash
tail -f /tmp/claude/-Users-bspremo-personal-Documents-Claude-text-mmo/tasks/b23f138.output
```

### Stop Server
```bash
kill $(cat /tmp/text-mmo-server.pid)
```

Or press `Ctrl+C` in the terminal where you started it.

### Restart Server
```bash
npm start
```

---

## Saved Data

Your world state is auto-saved every 5 minutes to:
```
./data/world.json
./data/history.json
```

The world persists between restarts!

---

## Have Fun!

The world is alive and evolving. Explore, collect items, meet NPCs, and watch the day turn to night. The Mysterious Stranger is out there somewhere...

Report any issues at: https://github.com/bspremo/text-mmo
