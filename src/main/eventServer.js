const http = require('http');
const { createPetEvent } = require('../shared/events');

function startEventServer(bus, options) {
  const host = options.host || '127.0.0.1';
  const port = options.port || 47231;

  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/events') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'not_found' }));
      return;
    }

    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 128 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        bus.publish(createPetEvent(payload));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: error.message }));
      }
    });
  });

  server.on('error', (error) => {
    console.error('[event-server]', error.message);
  });

  server.listen(port, host, () => {
    console.log(`[event-server] listening on http://${host}:${port}/events`);
  });

  return () => server.close();
}

module.exports = {
  startEventServer,
};
