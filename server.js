import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

class ProviderError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(payload);
}

async function fetchRandomOrg() {
  const endpoint = new URL('https://www.random.org/integers/');
  endpoint.searchParams.set('num', '18');
  endpoint.searchParams.set('min', '0');
  endpoint.searchParams.set('max', '1');
  endpoint.searchParams.set('col', '1');
  endpoint.searchParams.set('base', '2');
  endpoint.searchParams.set('format', 'plain');
  endpoint.searchParams.set('rnd', 'new');

  let response;
  try {
    response = await fetch(endpoint, {
      headers: { 'User-Agent': 'Xuanshu-LiuYao/1.0 (local divination application)' },
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    throw new ProviderError(`无法连接 RANDOM.ORG：${error.message}`);
  }

  const raw = await response.text();
  if (!response.ok) {
    throw new ProviderError(`RANDOM.ORG 返回 ${response.status}：${raw.slice(0, 160)}`);
  }

  const bits = raw.replace(/\s+/g, '');
  if (!/^[01]{18}$/.test(bits)) {
    throw new ProviderError('RANDOM.ORG 返回的数据不是 18 位二进制，已拒绝使用');
  }

  return {
    source: 'randomorg',
    provider: 'RANDOM.ORG 大气噪声',
    description: '由大气射频噪声采集的物理随机数，经服务端校验为 18 位均匀二进制。',
    bits,
    raw,
    proofUrl: endpoint.toString(),
    fetchedAt: new Date().toISOString(),
    digest: createHash('sha256').update(bits).digest('hex'),
  };
}

async function handleEntropy(requestUrl, response) {
  const source = requestUrl.searchParams.get('source') || 'randomorg';
  if (source !== 'randomorg') {
    sendJson(response, 400, { ok: false, error: '不支持的随机源' });
    return;
  }

  try {
    const payload = await fetchRandomOrg();
    sendJson(response, 200, { ok: true, ...payload });
  } catch (error) {
    sendJson(response, error.status || 502, {
      ok: false,
      error: error.message,
      hint: '可切换为“手动掷币”，用真实铜钱或硬币完成六次投掷后录入。',
    });
  }
}

async function serveStatic(requestUrl, request, response) {
  let pathname;
  try {
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch {
    response.writeHead(400);
    response.end('Bad Request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  const filePath = path.resolve(ROOT, `.${pathname}`);
  if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error('Not a file');
    const body = await readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      'Content-Type': MIME_TYPES[extension] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'",
      'Referrer-Policy': 'no-referrer',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not Found');
  }
}

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end('Method Not Allowed');
      return;
    }

    const requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (requestUrl.pathname === '/api/health') {
      sendJson(response, 200, {
        ok: true,
        service: '玄枢六爻梅花小六壬',
        entropy: 'randomorg',
        time: new Date().toISOString(),
      });
      return;
    }
    if (requestUrl.pathname === '/api/entropy') {
      await handleEntropy(requestUrl, response);
      return;
    }
    await serveStatic(requestUrl, request, response);
  } catch (error) {
    if (!response.headersSent) {
      sendJson(response, 500, { ok: false, error: error.message });
    } else {
      response.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`玄枢六爻梅花小六壬已启动：http://${HOST}:${PORT}`);
});

server.on('error', (error) => {
  console.error(`服务启动失败：${error.message}`);
  process.exitCode = 1;
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
