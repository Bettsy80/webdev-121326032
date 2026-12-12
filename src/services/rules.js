class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function requireUser(user, role) {
  if (!user) throw new AppError(401, 'SIGN_IN_REQUIRED', 'Please sign in first.');
  if (role && user.role !== role) throw new AppError(403, 'FORBIDDEN', 'You do not have permission.');
}

function validId(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || Number(value) > 2147483647) {
    throw new AppError(422, 'INVALID_INPUT', 'Provide a valid resource ID.');
  }
  return Number(value);
}

function requiredText(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new AppError(422, 'INVALID_INPUT', label + ' must contain 1 to ' + max + ' characters.');
  }
  return value.trim();
}

module.exports = { AppError, requireUser, validId, requiredText };
