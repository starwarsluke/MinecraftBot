const fs = require('fs');
const path = require('path');
const Logger = require('./src/logger');
const ConnectionManager = require('./src/connection');
const Navigator = require('./src/navigator');
const BehaviorManager = require('./src/behavior');
const StateManager = require('./src/state-manager');

class MinecraftBot {
  constructor(configPath = './config.json') {
    this.logger = new Logger({ debug: process.env.DEBUG === 'true' });
    this.config = this.loadConfig(configPath);
    this.connectionManager = null;
    this.navigator = null;
    this.behaviorManager = null;
    this.stateManager = null;
    this.running = false;
  }

  loadConfig(configPath) {
    try {
      if (!fs.existsSync(configPath)) {
        this.logger.warn(`Config file not found at ${configPath}, using example config`);
        configPath = './config.example.json';
      }

      const configData = fs.readFileSync(configPath, 'utf8');
      const config = JSON.parse(configData);
      this.logger.info('Configuration loaded successfully');
      return config;
    } catch (error) {
      this.logger.error(`Failed to load config: ${error.message}`);
      this.logger.info('Using default configuration');
      return this.getDefaultConfig();
    }
  }

  getDefaultConfig() {
    return {
      host: 'JakiSkywalkr.aternos.me',
      port: 34115,
      username: 'MinecraftBot',
      version: '1.20.1',
      maxRetries: 10,
      baseRetryDelay: 5000,
      searchRadius: 64,
      lowHealthThreshold: 10,
      lowFoodThreshold: 10,
      fleeDistance: 16,
      enablePatrol: false,
      patrolWaypoints: [],
      logLevel: 'info'
    };
  }

  async start() {
    if (this.running) {
      this.logger.warn('Bot is already running');
      return;
    }

    this.running = true;
    this.logger.info('Starting Minecraft automation bot...');
    this.logger.info(`Target server: ${this.config.host}:${this.config.port}`);
    this.logger.info(`Username: ${this.config.username}`);

    this.connectionManager = new ConnectionManager(this.config, this.logger);
    
    this.connectionManager.bot = null;
    await this.connectionManager.connect();

    const waitForBot = setInterval(() => {
      const bot = this.connectionManager.getBot();
      
      if (bot && bot.entity) {
        clearInterval(waitForBot);
        this.onBotReady(bot);
      }
    }, 1000);
  }

  onBotReady(bot) {
    this.logger.success('Bot is ready and spawned in world');
    
    this.stateManager = new StateManager(bot, this.logger);
    this.stateManager.startAutoSave();
    
    this.navigator = new Navigator(bot, this.logger, this.config);
    this.behaviorManager = new BehaviorManager(bot, this.logger, this.navigator, this.config);

    bot.on('death', () => {
      this.logger.warn('OPERATIONAL - Bot died, waiting for respawn');
      if (this.stateManager) {
        this.stateManager.incrementStat('deaths');
      }
    });

    bot.on('respawn', () => {
      this.logger.info('OPERATIONAL - Bot respawned, resuming activities');
      setTimeout(() => {
        this.behaviorManager.start();
      }, 2000);
    });

    bot.on('end', () => {
      this.logger.warn('Connection ended, saving state');
      if (this.stateManager) {
        this.stateManager.stopAutoSave();
      }
    });

    setTimeout(() => {
      this.behaviorManager.start();
      this.logger.system('Bot fully initialized and operational');
    }, 3000);
  }

  stop() {
    this.logger.info('Stopping bot...');
    this.running = false;
    
    if (this.stateManager) {
      this.stateManager.stopAutoSave();
    }
    
    if (this.behaviorManager) {
      this.behaviorManager.stopPatrol();
    }
    
    if (this.connectionManager) {
      this.connectionManager.disconnect();
    }
    
    this.logger.info('Bot stopped successfully');
  }

  getStatus() {
    const bot = this.connectionManager ? this.connectionManager.getBot() : null;
    
    const status = {
      running: this.running,
      connected: bot !== null,
      username: this.config.username,
      server: `${this.config.host}:${this.config.port}`
    };

    if (bot && bot.entity) {
      status.position = bot.entity.position;
      status.health = bot.health;
      status.food = bot.food;
      status.gameMode = bot.game.gameMode;
    }

    if (this.behaviorManager) {
      status.behavior = this.behaviorManager.getStatus();
    }

    return status;
  }

  showSummary() {
    this.logger.getSummary();
  }
}

const bot = new MinecraftBot();

bot.start();

process.on('SIGINT', () => {
  console.log('\nReceived SIGINT, shutting down gracefully...');
  bot.stop();
  setTimeout(() => {
    process.exit(0);
  }, 2000);
});

process.on('uncaughtException', (error) => {
  bot.logger.error(`System error: ${error.message}`);
});

process.on('unhandledRejection', (reason, promise) => {
  bot.logger.error(`System error: ${reason}`);
});

module.exports = MinecraftBot;
