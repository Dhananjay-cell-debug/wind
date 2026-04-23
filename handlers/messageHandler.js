const config = require('../config');

async function handleMessage(client, message) {
  const body = message.body.trim();

  if (!body.startsWith(config.prefix)) return;

  const [command, ...args] = body.slice(config.prefix.length).split(' ');

  switch (command.toLowerCase()) {
    case 'ping':
      await message.reply('Pong! Wind bot is active.');
      break;

    case 'help':
      await message.reply(
        `*Wind Bot Commands*\n` +
        `${config.prefix}ping — Check if bot is alive\n` +
        `${config.prefix}help — Show this menu\n` +
        `More commands coming soon...`
      );
      break;

    default:
      // Unknown command — ignore silently
      break;
  }
}

module.exports = { handleMessage };
