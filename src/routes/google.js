const { requireJson } = require('../middleware/require-json');
const { Router } = require('express');
const { requireUser, AppError } = require('../services/rules');

function googleRoutes(auth, google, cookie) {
  const router = Router();
  const browserCookie = cookie.base.secure ? '__Host-club_oauth' : 'club_oauth';
  const unavailable = () => new AppError(503, 'GOOGLE_DISABLED', 'Google sign-in is not configured.');

  async function begin(res, linkedToken) {
    if (!google) throw unavailable();
    const attempt = await auth.startGoogle(linkedToken);
    res.cookie(browserCookie, attempt.browser, { ...cookie.base, maxAge: 600000 });
    return google.authorizationUrl(attempt.state, attempt.verifier);
  }

  router.get('/login', async (req, res) => res.redirect(await begin(res)));
  router.post('/link', requireJson, async (req, res) => {
    requireUser(req.user);
    res.json({ next: await begin(res, req.cookies[cookie.name]) });
  });
  router.get('/callback', async (req, res) => {
    if (!google) throw unavailable();
    const current = req.cookies[cookie.name];
    const attempt = await auth.finishGoogle(req.query.state, req.cookies[browserCookie], current);
    res.clearCookie(browserCookie, cookie.base);
    if (typeof req.query.code !== 'string' || !req.query.code) {
      throw new AppError(401, 'GOOGLE_DENIED', 'Google sign-in was cancelled or denied.');
    }
    if (attempt.linked_session) requireUser(req.user);
    const user = await auth.googleLogin(await google.profile(req.query.code, attempt.verifier),
      attempt.linked_session ? req.user : null);
    await auth.revoke(current);
    res.cookie(cookie.name, await auth.newSession(user), cookie.options).redirect('/events');
  });
  return router;
}

module.exports = { googleRoutes };
