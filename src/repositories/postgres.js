const eventQuery = `
  SELECT e.*, c.name AS club, v.name AS venue, v.address,
    e.capacity - (SELECT count(*)::int FROM registrations r WHERE r.event_id = e.id) AS remaining
  FROM events e JOIN clubs c ON c.id = e.club_id JOIN venues v ON v.id = e.venue_id`;

function postgres(pool) {
  function queries(connection) {
    const all = async (sql, values) => (await connection.query(sql, values)).rows;
    const one = async (sql, values) => (await all(sql, values))[0];
    return {
      userByEmail: email => one('SELECT * FROM users WHERE email = $1', [email]),
      userByGoogle: subject => one('SELECT * FROM users WHERE google_subject = $1', [subject]),
      createUser: ({ name, email, passwordHash, subject }) => one(
        'INSERT INTO users (name, email, password_hash, google_subject) VALUES ($1,$2,$3,$4) RETURNING *',
        [name, email, passwordHash, subject]),
      linkGoogle: (id, subject) => one(
        'UPDATE users SET google_subject = $2 WHERE id = $1 AND (google_subject IS NULL OR google_subject = $2) RETURNING *',
        [id, subject]),
      createSession: (hash, userId, purpose) => one(
        "INSERT INTO sessions (token_hash,user_id,expires_at,purpose) VALUES ($1,$2,now() + interval '8 hours',$3) RETURNING expires_at", [hash, userId, purpose]),
      sessionUser: (hash, purpose) => one(
        'SELECT u.id, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() AND s.purpose = $2', [hash, purpose]),
      deleteSession: hash => connection.query('DELETE FROM sessions WHERE token_hash = $1', [hash]),
      createOAuthAttempt: (state, browser, verifier, linkedSession) => connection.query(
        'INSERT INTO oauth_attempts (state_hash,browser_hash,verifier,linked_session) VALUES ($1,$2,$3,$4)',
        [state, browser, verifier, linkedSession]),
      takeOAuthAttempt: (state, browser) => one(
        'DELETE FROM oauth_attempts WHERE state_hash = $1 AND browser_hash = $2 AND expires_at > now() RETURNING verifier, linked_session',
        [state, browser]),
      listEvents: () => all(eventQuery + ' WHERE e.starts_at > now() ORDER BY e.starts_at, e.id'),
      event: id => one(eventQuery + ' WHERE e.id = $1', [id]),
      catalog: async () => ({
        clubs: await all('SELECT id, name FROM clubs ORDER BY name'),
        venues: await all('SELECT id, name FROM venues ORDER BY name')
      }),
      referencesExist: async (clubId, venueId) => (await one(
        'SELECT EXISTS (SELECT 1 FROM clubs WHERE id = $1) AND EXISTS (SELECT 1 FROM venues WHERE id = $2) AS valid',
        [clubId, venueId])).valid,
      createEvent: (userId, { clubId, venueId, title, description, startsAt, capacity }) => one(
        'INSERT INTO events (organizer_id, club_id, venue_id, title, description, starts_at, capacity) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
        [userId, clubId, venueId, title, description, startsAt, capacity]),
      updateEvent: (id, { clubId, venueId, title, description, startsAt, capacity }) => one(
        'UPDATE events SET club_id=$2, venue_id=$3, title=$4, description=$5, starts_at=$6, capacity=$7 WHERE id=$1 RETURNING *',
        [id, clubId, venueId, title, description, startsAt, capacity]),
      lockEvent: id => one('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]),
      findRegistration: (userId, eventId) => one(
        'SELECT id FROM registrations WHERE user_id = $1 AND event_id = $2', [userId, eventId]),
      countRegistrations: async eventId => (await one(
        'SELECT count(*)::int AS count FROM registrations WHERE event_id = $1', [eventId])).count,
      insertRegistration: (userId, eventId) => one(
        'INSERT INTO registrations (user_id,event_id) VALUES ($1,$2) RETURNING *', [userId, eventId]),
      registration: id => one('SELECT * FROM registrations WHERE id = $1', [id]),
      deleteRegistration: (id, userId) => one(
        'DELETE FROM registrations WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]),
      listRegistrations: userId => all(
        'SELECT r.id, r.event_id, e.title, e.starts_at, v.name AS venue FROM registrations r JOIN events e ON e.id = r.event_id JOIN venues v ON v.id = e.venue_id WHERE r.user_id = $1 ORDER BY e.starts_at, r.id',
        [userId])
    };
  }

  return {
    ...queries(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
        const result = await work(queries(client));
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }
  };
}

module.exports = { postgres };
