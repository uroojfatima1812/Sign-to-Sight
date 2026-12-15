// Express application configuration (manual section 2.4). server.js starts it; tests import it.
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { env } from './config/env.js';
import sanitize from './middleware/sanitize.js';
import { noStore } from './middleware/cache.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { notFound, errorHandler } from './middleware/error.js';
import { langMiddleware } from './utils/i18n.js';
import apiRoutes from './routes/index.js';

const app = express();
app.disable('x-powered-by');
if (env.trustProxy) app.set('trust proxy', env.trustProxy);

// Content-Security-Policy. The only outside hosts: Google Identity (optional sign-in), Google Fonts,
// Hugging Face + jsDelivr (the in-browser Whisper speech model and its WebAssembly runtime).
const csp = {
  useDefaults: false,
  directives: {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'wasm-unsafe-eval'", 'blob:', 'https://accounts.google.com', 'https://cdn.jsdelivr.net'],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'media-src': ["'self'", 'blob:'],
    'connect-src': ["'self'", 'https://huggingface.co', 'https://*.huggingface.co', 'https://*.hf.co', 'https://cdn.jsdelivr.net', 'https://accounts.google.com', ...env.cspConnectExtra],
    'worker-src': ["'self'", 'blob:'],
    'frame-src': ['https://accounts.google.com'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'self'"],
  },
};
app.use(helmet({ contentSecurityPolicy: csp, crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, crossOriginResourcePolicy: { policy: 'same-site' } }));

// CORS: only the configured frontend origins (manual section 8.5)
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || env.clientUrls.includes(origin)),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Lang'],
  maxAge: 600,
}));
app.use(compression());
if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev'));

app.use('/api', noStore, apiLimiter, express.json({ limit: '4mb' }), sanitize, langMiddleware, apiRoutes);
app.use('/api', notFound); // unknown API routes: JSON 404, never the web page

// Built frontend (single-server deployment)
if (env.serveFrontend) {
  const indexFile = path.join(env.frontendDist, 'index.html');
  app.use(express.static(env.frontendDist, {
    index: false,
    // Vite puts a content hash in every file name inside /assets, so those never change: cache for a year
    setHeaders: (res, filePath) => {
      const name = path.basename(filePath);
      // The service worker and manifest must always be re-checked so app updates reach people
      if (name === 'sw.js' || name === 'manifest.webmanifest') res.set('Cache-Control', 'no-cache');
      else res.set('Cache-Control', filePath.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
      if (name === 'sw.js') res.set('Service-Worker-Allowed', '/');
    },
  }));
  // Single-page app: any other URL gets index.html (React Router decides what to show). Never cached.
  app.get('*', (req, res, next) => {
    if (path.extname(req.path)) return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexFile);
  });
}
app.use(notFound);
app.use(errorHandler);
export default app;
