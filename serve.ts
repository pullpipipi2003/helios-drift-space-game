import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const portFlag = process.argv.indexOf('--port');
const rawPort = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : 8080;
const port = Number.isInteger(rawPort) && rawPort > 0 && rawPort < 65536 ? rawPort : 8080;

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

createServer((req, res) => {
  const parsed = new URL(req.url ?? '/', 'http://127.0.0.1');
  const cleanPath = decodeURIComponent(parsed.pathname);
  const relPath = cleanPath.endsWith('/') ? `${cleanPath}index.html` : cleanPath;
  const diskPath = resolve(join(gameRoot, normalize(relPath)));
  if (diskPath !== gameRoot && !diskPath.startsWith(gameRoot + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const info = statSync(diskPath);
    if (!info.isFile()) throw new Error('Not a regular file');
    res.writeHead(200, {
      'content-type': TYPES[extname(diskPath).toLowerCase()] ?? 'application/octet-stream',
      'content-length': info.size,
      'cache-control': 'no-store',
    });
    createReadStream(diskPath).pipe(res);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Helios Drift static server ready at http://127.0.0.1:${port}`);
});
