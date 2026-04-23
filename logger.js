const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'logs', `wind-${new Date().toISOString().split('T')[0]}.log`);

function log(level, message) {
  const line = `[${new Date().toISOString()}] [${level}] ${message}`;
  console.log(line);
  fs.appendFileSync(logFile, line + '\n');
}

module.exports = {
  info: (msg) => log('INFO', msg),
  warn: (msg) => log('WARN', msg),
  error: (msg) => log('ERROR', msg),
};
