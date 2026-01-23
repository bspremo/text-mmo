import WebSocket from 'ws';
import readline from 'readline';

/**
 * Terminal-based client for the text MMO
 */
class GameClient {
  constructor(serverUrl = 'ws://localhost:8080') {
    this.serverUrl = serverUrl;
    this.ws = null;
    this.rl = null;
    this.connected = false;
    this.playerName = null;
  }

  /**
   * Connect to the server
   */
  connect() {
    console.log(`Connecting to ${this.serverUrl}...`);

    this.ws = new WebSocket(this.serverUrl);

    this.ws.on('open', () => {
      console.log('Connected to server!\n');
      this.connected = true;
      this.setupInput();
    });

    this.ws.on('message', (data) => {
      this.handleMessage(JSON.parse(data.toString()));
    });

    this.ws.on('close', () => {
      console.log('\nDisconnected from server.');
      this.connected = false;
      this.cleanup();
      process.exit(0);
    });

    this.ws.on('error', (error) => {
      console.error('Connection error:', error.message);
      process.exit(1);
    });
  }

  /**
   * Setup readline interface for input
   */
  setupInput() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '> '
    });

    this.rl.on('line', (line) => {
      this.handleInput(line.trim());
    });

    this.rl.on('close', () => {
      this.disconnect();
    });
  }

  /**
   * Handle incoming messages from server
   */
  handleMessage(message) {
    const { type, data, message: msg } = message;

    switch (type) {
      case 'welcome':
        console.log(msg);
        this.rl.prompt();
        break;

      case 'login_success':
        this.playerName = data.playerName;
        console.log(`\nWelcome, ${this.playerName}!\n`);
        break;

      case 'output':
        console.log(msg);
        if (this.rl) {
          this.rl.prompt();
        }
        break;

      case 'error':
        console.log(`ERROR: ${msg}`);
        if (this.rl) {
          this.rl.prompt();
        }
        break;

      default:
        console.log('Unknown message type:', type);
    }
  }

  /**
   * Handle user input
   */
  handleInput(input) {
    if (!input) {
      this.rl.prompt();
      return;
    }

    // Handle local commands
    if (input === '/quit' || input === '/exit') {
      console.log('Goodbye!');
      this.disconnect();
      return;
    }

    if (input === '/help' && !this.playerName) {
      console.log('Enter your character name to begin playing.');
      this.rl.prompt();
      return;
    }

    // Send to server
    if (!this.playerName) {
      // Login phase
      this.send({
        type: 'login',
        data: { name: input }
      });
    } else {
      // Game phase
      this.send({
        type: 'command',
        data: { command: input }
      });
    }
  }

  /**
   * Send message to server
   */
  send(message) {
    if (this.ws && this.connected) {
      this.ws.send(JSON.stringify(message));
    }
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
    this.cleanup();
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    if (this.rl) {
      this.rl.close();
      this.rl = null;
    }
  }
}

// Show banner
console.log('╔════════════════════════════════════════╗');
console.log('║     Text-Based MMO Client v0.1.0      ║');
console.log('╚════════════════════════════════════════╝\n');

// Parse command line arguments
const serverUrl = process.argv[2] || 'ws://localhost:8080';

// Create and connect client
const client = new GameClient(serverUrl);
client.connect();

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\nShutting down...');
  client.disconnect();
  process.exit(0);
});
