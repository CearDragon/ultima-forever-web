import { fileURLToPath } from 'node:url';
import httpServer from 'http-server';
import { playersOnlineMiddleware } from './players-online-middleware.mjs';

const server = httpServer.createServer({
  root: fileURLToPath(new URL('../dist', import.meta.url)),
  cache: -1,
  before: [(req, res) => playersOnlineMiddleware(req, res, () => res.emit('next'))],
});

server.listen(3000, () => console.log('Preview available at http://localhost:3000'));
