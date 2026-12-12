const { createHash } = require('node:crypto');
const { AppError } = require('../services/rules');

function googleClient({ clientId, clientSecret, callbackUrl, fetcher = fetch }) {
  if (!clientId || !clientSecret || !callbackUrl) return null;
  const redirectUri = new URL('/auth/google/callback', callbackUrl).href;
  return {
    authorizationUrl(state, verifier) {
      const query = new URLSearchParams({
        client_id: clientId, redirect_uri: redirectUri, response_type: 'code',
        scope: 'openid email profile', state, code_challenge_method: 'S256',
        code_challenge: createHash('sha256').update(verifier).digest('base64url')
      });
      return 'https://accounts.google.com/o/oauth2/v2/auth?' + query;
    },

    async profile(code, verifier) {
      try {
        const signal = AbortSignal.timeout(8000);
        const tokens = await fetcher('https://oauth2.googleapis.com/token', {
          method: 'POST', signal, redirect: 'error',
          body: new URLSearchParams({
            code, code_verifier: verifier, client_id: clientId, client_secret: clientSecret,
            redirect_uri: redirectUri, grant_type: 'authorization_code'
          })
        });
        if (!tokens.ok) throw new Error('Token exchange failed');
        const { access_token: accessToken } = await tokens.json();
        if (typeof accessToken !== 'string' || !accessToken) throw new Error('Missing access token');
        const response = await fetcher('https://openidconnect.googleapis.com/v1/userinfo', {
          signal, redirect: 'error', headers: { Authorization: 'Bearer ' + accessToken }
        });
        if (!response.ok) throw new Error('User information unavailable');
        return await response.json();
      } catch {
        throw new AppError(502, 'GOOGLE_UNAVAILABLE', 'Google sign-in is unavailable. Try again or use your password.');
      }
    }
  };
}

module.exports = { googleClient };
