# 🎮 Quick Start Guide

## The Server is Already Running! 🚀

Port: **8080**
PID: Check with `cat /tmp/text-mmo-server.pid`

---

## Connect and Play NOW

### Method 1: Built-in Client (Best Experience)

Open a **new terminal** and run:

```bash
cd /Users/bspremo-personal/Documents/Claude/text-mmo
npm run client
```

**What you'll see:**
```
╔════════════════════════════════════════╗
║     Text-Based MMO Client v0.1.0      ║
╚════════════════════════════════════════╝

Connecting to ws://localhost:8080...
Connected to server!

>
```

**Enter your character name** and start playing!

---

### Method 2: Telnet (Quick & Easy)

```bash
telnet localhost 8080
```

Then just start typing commands!

---

### Method 3: Netcat

```bash
nc localhost 8080
```

---

## Your First Commands

Once connected:

1. **Enter your name**: `YourName`
2. **Look around**: `look`
3. **Check commands**: `help`
4. **Start exploring**: `east` or `north`

---

## Essential Commands

```bash
look          # See your surroundings
north/n       # Move north
east/e        # Move east
south/s       # Move south
west/w        # Move west
take <item>   # Pick up an item
inventory     # Check what you're carrying
say <msg>     # Talk to others
who           # See who's online
help          # Show all commands
```

---

## The World Awaits

You start in **Town Square** with 8 locations to explore:
- Tavern, Forest, Crystal Cave, Mountain, Wizard's Tower...
- 4 NPCs to meet
- Items to collect
- A living world with day/night cycles

---

## Stop the Server

When you're done:

```bash
kill $(cat /tmp/text-mmo-server.pid)
```

---

**That's it! Have fun exploring The Forgotten Realm! 🗺️✨**
