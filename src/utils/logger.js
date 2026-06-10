const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};

const currentLevel = LOG_LEVELS.INFO;

function formatMessage(level, message, ...args) {
  const timestamp = new Date().toISOString();
  const formattedArgs = args.map(arg =>
    typeof arg === 'object' ? JSON.stringify(arg, null, 2) : arg
  ).join(' ');

  return `[${timestamp}] [${level}] ${message} ${formattedArgs}`;
}

function debug(message, ...args) {
  if (currentLevel <= LOG_LEVELS.DEBUG) {
    console.debug(formatMessage('DEBUG', message, ...args));
  }
}

function info(message, ...args) {
  if (currentLevel <= LOG_LEVELS.INFO) {
    console.info(formatMessage('INFO', message, ...args));
  }
}

function warn(message, ...args) {
  if (currentLevel <= LOG_LEVELS.WARN) {
    console.warn(formatMessage('WARN', message, ...args));
  }
}

function error(message, ...args) {
  if (currentLevel <= LOG_LEVELS.ERROR) {
    console.error(formatMessage('ERROR', message, ...args));
  }
}

export default {
  debug,
  info,
  warn,
  error
};
