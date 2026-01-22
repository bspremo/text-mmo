# Text-based MMO Engine

A narrative-agnostic text-based MMO engine with a persistent, evolving world.

## Features

- **Generic Architecture**: Core engine is story-agnostic, supporting any narrative (fantasy, sci-fi, horror, etc.)
- **Persistent World**: All world state and player data saved and continuously evolving
- **Multiplayer**: Real-time WebSocket-based server supporting multiple simultaneous players
- **Dynamic Evolution**: World changes based on player actions, time-based events, and emergent storytelling
- **Pluggable Narratives**: Easy-to-swap story modules that define the world's theme and content

## Architecture

```
text-mmo/
├── server/
│   ├── engine/          # Core game engine (narrative-agnostic)
│   │   ├── World.js     # Room/location management
│   │   ├── Entity.js    # Players, NPCs, items
│   │   ├── Action.js    # Command processing
│   │   └── Evolution.js # World change systems
│   ├── narrative/       # Pluggable story modules
│   │   └── fantasy/     # Example: fantasy narrative
│   ├── database/        # Persistence layer
│   ├── network/         # WebSocket server
│   └── index.js         # Entry point
├── client/
│   └── client.js        # Terminal-based client
└── shared/
    └── commands.js      # Shared command definitions
```

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
npm start

# In another terminal, connect a client
npm run client
```

## Technology Stack

- Node.js with ES modules
- WebSocket (ws) for real-time multiplayer
- SQLite for data persistence
- UUID for entity identification

## Roadmap

- [ ] Core world engine
- [ ] WebSocket multiplayer server
- [ ] Database persistence layer
- [ ] Narrative plugin system
- [ ] World evolution mechanics
- [ ] Example fantasy narrative
- [ ] Terminal client interface

## License

MIT
