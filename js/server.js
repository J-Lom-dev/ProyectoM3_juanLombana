import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from '../api/functions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

async function loadEnvFile() {
  try {
    const raw = await readFile(path.join(ROOT_DIR, '.env'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch {
    // Continuar si no existe .env
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload demasiado grande'));
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function createVercelRes(nodeRes) {
  return {
    setHeader(key, value) {
      nodeRes.setHeader(key, value);
    },
    status(code) {
      nodeRes.statusCode = code;
      return this;
    },
    json(data) {
      if (!nodeRes.getHeader('Content-Type')) {
        nodeRes.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      nodeRes.end(JSON.stringify(data));
      return this;
    },
    end(chunk) {
      nodeRes.end(chunk);
      return this;
    }
  };
}

await loadEnvFile();

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/functions') {
    try {
      const rawBody = req.method === 'POST' ? await readJsonBody(req) : '';
      const reqLike = {
        method: req.method,
        headers: req.headers,
        body: rawBody || undefined
      };
      await handler(reqLike, createVercelRes(res));
    } catch (error) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: error.message || 'Error interno del servidor' }));
    }
    return;
  }

  const decodedPath = decodeURIComponent(urlPath);
  const candidatePath = path.join(
    ROOT_DIR,
    decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '')
  );

  // Evitar acceso fuera de la carpeta del proyecto
  if (!candidatePath.startsWith(ROOT_DIR)) {
    res.statusCode = 403;
    res.end('Acceso denegado');
    return;
  }

  try {
    const ext = path.extname(candidatePath).toLowerCase();
    if (ext && MIME_TYPES[ext]) {
      const file = await readFile(candidatePath);
      res.setHeader('Content-Type', MIME_TYPES[ext]);
      res.end(file);
      return;
    }
  } catch {
    // Si no existe archivo físico, aplicar fallback SPA a index.html
  }

  try {
    const html = await readFile(path.join(ROOT_DIR, 'index.html'));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
  } catch {
    res.statusCode = 500;
    res.end('No se encontró index.html');
  }
});

server.listen(PORT, () => {
  console.log(`Servidor local listo en http://localhost:${PORT}`);
});
