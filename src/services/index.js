const { authService } = require('./auth');
const { eventService } = require('./events');
const { registrationService } = require('./registrations');
const { descriptionService } = require('./descriptions');

function servicesFor(repository, modelClient) {
  return {
    auth: authService(repository),
    events: eventService(repository),
    registrations: registrationService(repository),
    descriptions: descriptionService(modelClient)
  };
}

module.exports = { servicesFor };
