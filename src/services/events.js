const { AppError, requireUser, validId, requiredText } = require('./rules');

function eventInput(input) {
  const startsAt = new Date(input.startsAt);
  if (typeof input.startsAt !== 'string' || !Number.isFinite(startsAt.getTime()) || startsAt <= new Date()) {
    throw new AppError(422, 'INVALID_DATE', 'Choose a future date and time.');
  }
  return {
    title: requiredText(input.title, 'Title', 120),
    description: requiredText(input.description, 'Description', 2000),
    startsAt,
    clubId: validId(input.clubId),
    venueId: validId(input.venueId),
    capacity: validId(input.capacity)
  };
}

function eventService(repository) {
  async function checkReferences(data, event) {
    if (!await data.referencesExist(event.clubId, event.venueId)) {
      throw new AppError(422, 'INVALID_CATALOG', 'Select an existing club and venue.');
    }
  }

  return {
    listUpcoming(user) {
      requireUser(user);
      return repository.listEvents();
    },

    async detail(user, id) {
      requireUser(user);
      const event = await repository.event(validId(id));
      if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'That event could not be found.');
      return event;
    },

    catalog(user) {
      requireUser(user, 'organizer');
      return repository.catalog();
    },

    async create(user, input) {
      requireUser(user, 'organizer');
      const event = eventInput(input);
      await checkReferences(repository, event);
      return repository.createEvent(user.id, event);
    },

    async update(user, id, input) {
      requireUser(user, 'organizer');
      id = validId(id);
      return repository.transaction(async data => {
        const old = await data.lockEvent(id);
        if (!old) throw new AppError(404, 'EVENT_NOT_FOUND', 'That event could not be found.');
        if (old.organizer_id !== user.id) {
          throw new AppError(403, 'FORBIDDEN', 'You can only edit your own events.');
        }
        const event = eventInput(input);
        if (event.capacity < await data.countRegistrations(id)) {
          throw new AppError(409, 'CAPACITY_BELOW_REGISTRATIONS', 'Capacity cannot be lower than the number of registrations.');
        }
        await checkReferences(data, event);
        return data.updateEvent(id, event);
      });
    }
  };
}

module.exports = { eventService };
