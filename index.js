const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcodeTerminal = require('qrcode-terminal');
const QRCode = require('qrcode');
const path = require('path');
const { handleMessage } = require('./handlers/messageHandler');
const { registerRoutines } = require('./routines');
const logger = require('./logger');
const config = require('./config');

const QR_IMAGE_PATH = path.join(__dirname, 'qr.png');

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: config.sessionPath }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

client.on('qr', async (qr) => {
  logger.info('QR code received — scan with your phone to connect:');
  qrcodeTerminal.generate(qr, { small: true });
  try {
    await QRCode.toFile(QR_IMAGE_PATH, qr, { width: 400 });
    logger.info(`QR also saved as image: ${QR_IMAGE_PATH}`);
  } catch (err) {
    logger.warn(`Could not save QR image: ${err.message}`);
  }
});

client.on('authenticated', () => {
  logger.info('Authenticated successfully.');
});

client.on('auth_failure', (msg) => {
  logger.error(`Authentication failed: ${msg}`);
});

client.on('ready', () => {
  logger.info(`${config.botName} bot is ready.`);
  registerRoutines(client);
});

client.on('message', async (message) => {
  try {
    await handleMessage(client, message);
  } catch (err) {
    logger.error(`Message handling error: ${err.message}`);
  }
});

client.on('disconnected', (reason) => {
  logger.warn(`Bot disconnected: ${reason}`);
  process.exit(1);
});

process.on('SIGINT', async () => {
  logger.info('Shutting down Wind bot...');
  await client.destroy();
  process.exit(0);
});

client.initialize();
