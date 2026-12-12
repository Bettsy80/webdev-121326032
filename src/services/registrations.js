const { AppError, requireUser, validId } = require('./rules');

function registrationService(repository) {
  return {
    async registerForEvent(user, eventId) {
      requireUser(user, 'student');
      eventId = validId(eventId);
      return repository.transaction(async data => {
        const event = await data.lockEvent(eventId);
        if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'That event could not be found.');
        if (new Date(event.starts_at) <= new Date()) {
          throw new AppError(409, 'EVENT_STARTED', 'This event has already started.');
        }
        if (await data.findRegistration(user.id, eventId)) {
          throw new AppError(409, 'ALREADY_REGISTERED', 'You are already registered for this event.');
        }
        if (await data.countRegistrations(eventId) >= event.capacity) {
          throw new AppError(409, 'EVENT_FULL', 'There are no seats left for this event.');
        }
        return data.insertRegistration(user.id, eventId);
      });
    },

    async cancelRegistration(user, registrationId) {
      requireUser(user, 'student');
      registrationId = validId(registrationId);
      return repository.transaction(async data => {
        const registration = await data.registration(registrationId);
        if (!registration) throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'That registration could not be found.');
        if (registration.user_id !== user.id) {
          throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own registrations.');
        }
        await data.lockEvent(registration.event_id);
        if (!await data.deleteRegistration(registrationId, user.id)) {
          throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'That registration could not be found.');
        }
        return { id: registrationId };
      });
    },

    listMine(user) {
      requireUser(user, 'student');
      return repository.listRegistrations(user.id);
    }
  };
}

module.exports = { registrationService };
