// Routines are registered here and run independently via node-cron
// Each routine gets the `client` so it can send messages

function registerRoutines(client) {
  // Routines will be added here as we discuss them
  // Example structure:
  // const cron = require('node-cron');
  // cron.schedule('0 9 * * *', () => { /* morning task */ }, { timezone: 'Asia/Kolkata' });

  console.log('[Wind] Routines registered.');
}

module.exports = { registerRoutines };
