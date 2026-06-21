const http = require('http');

const DEFAULT_ENDPOINT = {
  host: process.env.USAGI_EVENT_HOST || '127.0.0.1',
  port: Number(process.env.USAGI_EVENT_PORT || 47231),
  path: '/events',
};

function sendPetEvent(event, options = {}) {
  const payload = JSON.stringify(event);
  const timeout = options.timeoutMs || 1200;

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const req = http.request({
      ...DEFAULT_ENDPOINT,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout,
    }, (res) => {
      res.resume();
      res.on('end', done);
    });

    req.on('error', () => {
      // The wrapper should never break the real tool just because the pet is closed.
      done();
    });
    req.on('timeout', () => {
      req.destroy();
      done();
    });
    req.end(payload);
  });
}

module.exports = {
  sendPetEvent,
};
