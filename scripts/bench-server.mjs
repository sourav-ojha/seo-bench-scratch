// Benchmark stand-in for a server: the factory drives apps through a start command, a ready URL and a log file,
// and this project is a CLI. GET /health answers 200; every start and request is appended to .bench-logs/app.log.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const logDir = path.join(process.cwd(), '.bench-logs');
fs.mkdirSync(logDir, { recursive: true });
const log = (line) => fs.appendFileSync(path.join(logDir, 'app.log'), `${new Date().toISOString()} ${line}\n`);

const server = http.createServer((req, res) => {
  log(`${req.method} ${req.url}`);
  if (req.url === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok\n'); return; }
  res.writeHead(404); res.end();
});
server.listen(port, host, () => log(`listening on ${host}:${port}`));
const stop = () => server.close(() => process.exit(0));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
