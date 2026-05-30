import path from 'path';
import fs from 'fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
const SAVE_DIR = path.resolve(__dirname, 'save');
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), {
        name: 'save-api',
        configureServer(server) {
          server.middlewares.use('/api/saves', (req, res) => {
            if (req.method === 'GET') {
              try {
                if (!fs.existsSync(SAVE_DIR)) { fs.mkdirSync(SAVE_DIR, { recursive: true }); return res.end('[]'); }
                const files = fs.readdirSync(SAVE_DIR).filter(f => f.endsWith('.json'));
                const list = files.map(f => {
                  try { return JSON.parse(fs.readFileSync(path.join(SAVE_DIR, f), 'utf-8')); } catch { return null; }
                }).filter(Boolean);
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(list));
              } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
            } else { res.statusCode = 404; res.end(); }
          });
          server.middlewares.use('/api/save/', (req, res) => {
            const id = req.url?.slice(1);
            if (req.method === 'GET' && id) {
              try {
                const filePath = path.join(SAVE_DIR, `${id}.json`);
                if (!fs.existsSync(filePath)) { res.statusCode = 404; return res.end(JSON.stringify(null)); }
                res.setHeader('Content-Type', 'application/json');
                res.end(fs.readFileSync(filePath, 'utf-8'));
              } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
            } else if (req.method === 'POST' && id) {
              let body = '';
              req.on('data', chunk => body += chunk);
              req.on('end', () => {
                try {
                  if (!fs.existsSync(SAVE_DIR)) fs.mkdirSync(SAVE_DIR, { recursive: true });
                  fs.writeFileSync(path.join(SAVE_DIR, `${id}.json`), body, 'utf-8');
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ ok: true }));
                } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
              });
            } else if (req.method === 'DELETE' && id) {
              try {
                const filePath = path.join(SAVE_DIR, `${id}.json`);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
                res.end(JSON.stringify({ ok: true }));
              } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
            } else { res.statusCode = 404; res.end(); }
          });
        }
      }],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
