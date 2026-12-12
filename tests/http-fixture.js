const { createApp } = require('../src/app');

async function httpApp(t, services, google, checkDatabase) {
  const server = createApp({ services, google, checkDatabase }).listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.on('listening', resolve);
    server.on('error', reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;
  return async (path, { method = 'GET', body, cookie, headers } = {}) => {
    const response = await fetch(url + path, {
      method, redirect: 'manual',
      headers: {
        ...(method === 'GET' ? {} : { 'Content-Type': 'application/json' }),
        ...(cookie ? { Cookie: cookie } : {}), ...headers
      },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {})
    });
    return {
      status: response.status,
      location: response.headers.get('location'),
      cookies: response.headers.getSetCookie().map(value => value.split(';')[0]),
      body: response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text()
    };
  };
}

module.exports = { httpApp };
