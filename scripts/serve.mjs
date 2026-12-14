#!/usr/bin/env node
/**
 * 证迹 CertTrail —— 零依赖静态服务器
 *
 * ES Module 在 file:// 协议下无法跨文件 import，所以用这个小服务器托管应用。
 * 用法：
 *   node scripts/serve.mjs            # http://127.0.0.1:5173
 *   node scripts/serve.mjs --port 8080
 *   node scripts/serve.mjs --open     # 启动后自动打开浏览器
 */
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const argv = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = argv.indexOf(name);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : fallback;
};
const PORT = Number(getArg('--port', process.env.PORT || 5173));
const HOST = getArg('--host', '127.0.0.1');
const AUTO_OPEN = argv.includes('--open');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/** 阻止目录穿越：解析后必须仍在 ROOT 内 */
function safeJoin(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  const clean = path.normalize(decoded).replace(/^([/\\])+/, '');
  const full = path.join(ROOT, clean);
  if (!full.startsWith(ROOT)) return null;
  return full;
}

const server = http.createServer(async (req, res) => {
  const urlPath = req.url === '/' ? '/index.html' : req.url;
  let file = safeJoin(urlPath);

  if (!file) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  try {
    let stat = await fsp.stat(file);
    if (stat.isDirectory()) {
      file = path.join(file, 'index.html');
      stat = await fsp.stat(file);
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'content-length': stat.size,
      'cache-control': 'no-store',
      'service-worker-allowed': '/',
    });
    fs.createReadStream(file).pipe(res);
  } catch {
    // SPA 回退：未知路径交给前端路由处理
    try {
      const html = await fsp.readFile(path.join(ROOT, 'index.html'));
      res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' });
      res.end(html);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
    }
  }
});

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}/`;
  console.log(`\n  证迹 CertTrail 已启动\n  ${url}\n  数据保存在浏览器本地（IndexedDB），不上传任何服务器。\n  按 Ctrl+C 停止。\n`);
  if (AUTO_OPEN) openBrowser(url);
});

function openBrowser(url) {
  const platform = process.platform;
  const cmd =
    platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : platform === 'darwin' ? ['open', [url]]
    : ['xdg-open', [url]];
  try {
    spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref();
  } catch {
    /* 打不开就算了，用户手动访问即可 */
  }
}

process.on('SIGINT', () => {
  console.log('\n  已停止。\n');
  server.close(() => process.exit(0));
});
