const path = require('path');

const DEFAULT_CONFIG = Object.freeze({
  pet: {
    id: 'usagi-codex',
    scale: 0.61,
  },
  window: {
    width: 620,
    height: 460,
    alwaysOnTop: true,
  },
  adapters: {
    mock: false,
    codexDesktop: true,
    codexCli: false,
    claudeCode: false,
  },
  paths: {
    codexHome: path.join(process.env.USERPROFILE || process.env.HOME || '', '.codex'),
  },
  eventServer: {
    host: '127.0.0.1',
    port: 47231,
  },
});

module.exports = {
  DEFAULT_CONFIG,
};
