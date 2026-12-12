const { randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { AppError, requiredText } = require('./rules');

const derive = promisify(scrypt);
const tokenHash = value => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(32).toString('base64url');
const publicUser = ({ id, name, role }) => ({ id, name, role });

function emailAddress(value) {
  const email = requiredText(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(422, 'INVALID_EMAIL', 'Enter a valid email address.');
  }
  return email;
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + (await derive(password, salt, 64)).toString('hex');
}

async function matches(password, hash) {
  const [salt, stored] = (hash ?? 'missing-account-salt:' + '0'.repeat(128)).split(':');
  const actual = await derive(password, salt, 64);
  return timingSafeEqual(actual, Buffer.from(stored, 'hex')) && Boolean(hash);
}

function authService(repository) {
  const conflict = () => new AppError(409, 'ACCOUNT_EXISTS', 'This email is already registered. Sign in to link Google.');

  return {
    async register({ name, email, password }) {
      name = requiredText(name, 'Name', 100);
      email = emailAddress(email);
      if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        throw new AppError(422, 'INVALID_PASSWORD', 'Choose a password of 8 to 128 characters.');
      }
      try {
        return publicUser(await repository.createUser({ name, email, passwordHash: await hashPassword(password) }));
      } catch (error) {
        if (error.code === '23505') throw conflict();
        throw error;
      }
    },

    async login({ email, password }) {
      email = emailAddress(email);
      const user = await repository.userByEmail(email);
      if (typeof password !== 'string' || password.length > 128 ||
          !await matches(password, user?.password_hash)) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
      }
      return publicUser(user);
    },

    async googleLogin(profile, linkingUser) {
      if (profile?.email_verified !== true || typeof profile.sub !== 'string' || !profile.sub || profile.sub.length > 255) {
        throw new AppError(401, 'GOOGLE_UNVERIFIED', 'Google did not verify this identity.');
      }
      const existing = await repository.userByGoogle(profile.sub);
      if (existing && (!linkingUser || linkingUser.id === existing.id)) return publicUser(existing);

      try {
        if (linkingUser) {
          const linked = !existing && await repository.linkGoogle(linkingUser.id, profile.sub);
          if (!linked) throw new AppError(409, 'GOOGLE_ALREADY_LINKED', 'A Google account is already linked.');
          return publicUser(linked);
        }
        const email = emailAddress(profile.email);
        if (await repository.userByEmail(email)) throw conflict();
        const name = requiredText(profile.name || email, 'Name', 254);
        return publicUser(await repository.createUser({ name, email, subject: profile.sub }));
      } catch (error) {
        if (error.code !== '23505') throw error;
        const concurrent = !linkingUser && await repository.userByGoogle(profile.sub);
        if (concurrent) return publicUser(concurrent);
        throw conflict();
      }
    },

    async newSession(user, purpose = 'web') {
      const token = randomToken();
      await repository.createSession(tokenHash(token), user.id, purpose);
      return token;
    },

    sessionUser(token, purpose = 'web') {
      if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return null;
      return repository.sessionUser(tokenHash(token), purpose);
    },

    async startGoogle(linkedToken) {
      const state = randomToken();
      const browser = randomToken();
      const verifier = randomToken();
      await repository.createOAuthAttempt(tokenHash(state), tokenHash(browser), verifier,
        linkedToken ? tokenHash(linkedToken) : null);
      return { state, browser, verifier };
    },

    async finishGoogle(state, browser, currentToken) {
      const valid = value => typeof value === 'string' && /^[\w-]{43}$/.test(value);
      const attempt = valid(state) && valid(browser) &&
        await repository.takeOAuthAttempt(tokenHash(state), tokenHash(browser));
      if (!attempt || (attempt.linked_session &&
          (!valid(currentToken) || attempt.linked_session !== tokenHash(currentToken)))) {
        throw new AppError(401, 'GOOGLE_STATE_INVALID', 'Restart Google sign-in from Club Events.');
      }
      return attempt;
    },

    revoke(token) {
      if (typeof token === 'string' && /^[\w-]{43}$/.test(token)) {
        return repository.deleteSession(tokenHash(token));
      }
    }
  };
}

module.exports = { authService, randomToken, tokenHash };
