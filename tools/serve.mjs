import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = await realpath(fileURLToPath(new URL('../web/', import.meta.url)));
const types = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg':'image/jpeg', '.svg': 'image/svg+xml' };
// 预览仅提供 web 静态文件，不创建账号、数据库或 API。部署时可直接托管 web 目录。
const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const candidate = await realpath(path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname)));
    if (!candidate.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    const body = await readFile(candidate);
    res.writeHead(200, { 'Content-Type': (types[path.extname(candidate)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(Number(process.env.PORT || 4173), process.env.HOST || '127.0.0.1', () => console.log('Calm Tile Match static preview: http://127.0.0.1:' + server.address().port));
