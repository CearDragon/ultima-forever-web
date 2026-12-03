import playersOnline from '../api/players-online/index.js';

export function playersOnlineMiddleware(req, res, next) {
  if (req.url.split('?')[0] !== '/api/players-online' || req.method !== 'GET') {
    next();
    return;
  }

  const context = { log: console };
  playersOnline(context).then(() => {
    res.writeHead(context.res.status, {
      ...context.res.headers,
      'Content-Type': 'application/json; charset=utf-8',
    });
    res.end(JSON.stringify(context.res.body));
  }).catch((error) => {
    console.error('Unable to serve player count:', error);
    res.writeHead(500);
    res.end();
  });
}
