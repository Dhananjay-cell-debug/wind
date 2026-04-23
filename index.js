const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const { handleMessage } = require('./handlers/messageHandler');
const { registerRoutines } = require('./routines');
const logger = require('./logger');
const config = require('./config');

const PHONE_NUMBER = process.env.PHONE_NUMBER || '';
let retryCount = 0;
const MAX_RETRIES = 5;

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionPath);

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
  });

  // Use pairing code instead of QR — much more reliable
  if (!sock.authState.creds.registered && PHONE_NUMBER) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PHONE_NUMBER);
        logger.info(`\n\n  *** PAIRING CODE: ${code} ***\n  Go to WhatsApp > Linked Devices > Link with Phone Number\n`);
      } catch (err) {
        logger.error(`Pairing code error: ${err.message}`);
      }
    }, 3000);
  } else if (!sock.authState.creds.registered) {
    logger.warn('Set PHONE_NUMBER in .env to get a pairing code (e.g. PHONE_NUMBER=918652106713)');
  }

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error instanceof Boom
        ? lastDisconnect.error.output?.statusCode
        : null;
      const loggedOut = statusCode === DisconnectReason.loggedOut;

      if (loggedOut) {
        logger.warn('Logged out. Delete the session/ folder and restart.');
        process.exit(1);
      }

      if (retryCount < MAX_RETRIES) {
        const delay = Math.min(1000 * 2 ** retryCount, 30000);
        retryCount++;
        logger.warn(`Connection closed (attempt ${retryCount}/${MAX_RETRIES}). Retrying in ${delay / 1000}s...`);
        setTimeout(startBot, delay);
      } else {
        logger.error('Max retries reached. Exiting.');
        process.exit(1);
      }
    }

    if (connection === 'open') {
      retryCount = 0;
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
