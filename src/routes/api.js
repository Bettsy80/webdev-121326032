const { Router } = require('express');
const { requireUser, AppError } = require('../services/rules');

const { requireJson } = require('../middleware/require-json');

function apiRoutes(services, cookie) {
  const { auth, events, registrations, descriptions } = services;
  const api = Router();

  api.post('/auth/register', requireJson, async (req, res) => {
    res.status(201).json({ user: await auth.register(req.body), message: 'Account created. You can sign in now.' });
  });
  api.post('/auth/login', requireJson, async (req, res) => {
    const user = await auth.login(req.body);
    await auth.revoke(req.cookies[cookie.name]);
    res.cookie(cookie.name, await auth.newSession(user), cookie.options).json({ user, next: '/events' });
  });

  api.use((req, res, next) => {
    requireUser(req.user);
    if (['POST', 'PATCH'].includes(req.method)) return requireJson(req, res, next);
    next();
  });
  api.get('/me', (req, res) => res.json(req.user));
  api.post('/auth/logout', async (req, res) => {
    await auth.revoke(req.cookies[cookie.name]);
    res.clearCookie(cookie.name, cookie.base).json({ next: '/login' });
  });
  api.post('/auth/mcp-token', async (req, res) => {
    res.status(201).json({ token: await auth.newSession(req.user, 'mcp'), expiresIn: 28800 });
  });
  api.get('/events', async (req, res) => res.json(await events.listUpcoming(req.user)));
  api.get('/events/:id', async (req, res) => res.json(await events.detail(req.user, req.params.id)));
  api.get('/catalog', async (req, res) => res.json(await events.catalog(req.user)));
  api.post('/events', async (req, res) => res.status(201).json(await events.create(req.user, req.body)));
  api.patch('/events/:id', async (req, res) => res.json(await events.update(req.user, req.params.id, req.body)));
  api.post('/events/:eventId/registrations', async (req, res) => {
    res.status(201).json(await registrations.registerForEvent(req.user, req.params.eventId));
  });
  api.get('/registrations', async (req, res) => res.json(await registrations.listMine(req.user)));
  api.delete('/registrations/:id', async (req, res) => {
    res.json(await registrations.cancelRegistration(req.user, req.params.id));
  });
  api.post('/descriptions/suggest', async (req, res) => res.json(await descriptions.suggest(req.user, req.body)));
  api.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'This API endpoint could not be found.')));
  return api;
}

module.exports = { apiRoutes };
