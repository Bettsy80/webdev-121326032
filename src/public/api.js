export async function request(path, method = 'GET', data = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      ...(method === 'GET' ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
    });
  } catch {
    throw new Error('Club Events is unreachable. Check your connection and try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new Error(result?.message || 'Club Events could not complete this request.');
  }
  return result;
}
