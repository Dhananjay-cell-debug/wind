const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const QRCode = require('qrcode');
const path = require('path');
const { handleMessage } = require('./handlers/messageHandler');
const { registerRoutines } = require('./routines');
const logger = require('./logger');
const config = require('./config');

const QR_IMAGE_PATH = path.join(__dirname, 'qr.png');

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionPath);

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      logger.info('QR code received — saving to qr.png');
      await QRCode.toFile(QR_IMAGE_PATH, qr, { width: 400 });
      logger.info(`QR saved at: ${QR_IMAGE_PATH} — open and scan with WhatsApp`);
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error instanceof Boom &&
        lastDisconnect.error.output?.statusCode !== DisconnectReason.loggedOut;

      logger.warn(`Connection closed. Reconnect: ${shouldReconnect}`);
      if (shouldReconnect) startBot();
    }

    if (connection === 'open') {
      logger.info(`${config.botName} bot is connected and ready.`);
      registerRoutines(sock);
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const message of messages) {
      if (!message.key.fromMe) {
        try {
          await handleMessage(sock, message);
        } catch (err) {
          logger.error(`Message handling error: ${err.message}`);
        }
      }
    }
  });
}

process.on('SIGINT', () => {
  logger.info('Shutting down Wind bot...');
  process.exit(0);
});

startBot();
