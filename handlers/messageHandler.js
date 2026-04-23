const config = require('../config');

async function handleMessage(sock, message) {
  const body = message.message?.conversation ||
    message.message?.extendedTextMessage?.text || '';

  if (!body.startsWith(config.prefix)) return;

  const [command, ...args] = body.slice(config.prefix.length).split(' ');
  const jid = message.key.remoteJid;

  switch (command.toLowerCase()) {
    case 'ping':
      await sock.sendMessage(jid, { text: 'Pong! Wind bot is active.' });
      break;

    case 'help':
      await sock.sendMessage(jid, {
        text:
          `*Wind Bot Commands*\n` +
          `${config.prefix}ping — Check if bot is alive\n` +
          `${config.prefix}help — Show this menu\n` +
          `More commands coming soon...`,
      });
      break;

    default:
      break;
  }
}

module.exports = { handleMessage };
