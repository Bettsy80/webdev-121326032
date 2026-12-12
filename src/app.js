const express = require('express');
const { join } = require('node:path');
const { apiRoutes } = require('./routes/api');
const { googleRoutes } = require('./routes/google');
const { AppError } = require('./services/rules');

function createApp({ services, google, checkDatabase, secure = false }) {
  const app = express();
  const base = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
  const cookie = {
    name: secure ? '__Host-club_session' : 'club_session', base,
    options: { ...base, maxAge: 8 * 60 * 60 * 1000 }
  };
  app.disable('x-powered-by');
  app.get('/health', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      await checkDatabase();
      res.json({ status: 'ok', db: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable', db: 'unavailable' });
    }
  });
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' https://cdn.jsdelivr.net; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    });
    next();
  });
  app.use('/assets', express.static(join(__dirname, 'public')));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      if (['cross-site', 'same-site'].includes(req.get('Sec-Fetch-Site'))) {
        throw new AppError(403, 'CROSS_ORIGIN', 'Open Club Events directly to perform this action.');
      }
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));
  app.use(async (req, res, next) => {
    req.body ??= {};
    req.cookies = Object.fromEntries((req.get('Cookie') || '').split(/; */)
      .filter(part => part.includes('=')).map(part => part.split(/=(.*)/s, 2)));
    req.user = await services.auth.sessionUser(req.cookies[cookie.name]);
    next();
  });

  app.use('/api', apiRoutes(services, cookie));
  app.use('/auth/google', googleRoutes(services.auth, google, cookie));

  const page = (req, res) => res.sendFile(join(__dirname, 'views/index.html'));
  app.get('/', (req, res) => res.redirect(req.user ? '/events' : '/login'));
  app.get(['/login', '/register'], page);
  app.get(['/events', '/events/:id', '/my-registrations', '/organizer/events/new', '/organizer/events/:id/edit'],
    (req, res) => req.user ? page(req, res) : res.redirect('/login'));

  app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'This page could not be found.')));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const known = error instanceof AppError;
    const status = known ? error.status : [400, 413].includes(error.status) ? error.status : 500;
    const message = known ? error.message : status === 500 ? 'Club Events could not complete this request.' : 'The request body is invalid.';
    if (req.path.startsWith('/api/') || req.method !== 'GET') {
      return res.status(status).json({ code: known ? error.code : 'REQUEST_FAILED', message });
    }
    res.status(status).type('text').send(message + '\nReturn to /login or /events.');
  });
  return app;
}

module.exports = { createApp };
