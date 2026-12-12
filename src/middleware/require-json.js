const { AppError } = require('../services/rules');

function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    throw new AppError(415, 'JSON_REQUIRED', 'Send an application/json request.');
  }
  next();
}

module.exports = { requireJson };
