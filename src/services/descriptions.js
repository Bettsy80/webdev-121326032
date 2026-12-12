const { requireUser, requiredText } = require('./rules');

const fallback = 'AI suggestion unavailable; enter the description manually.';

function descriptionService(client, timeout = 5000) {
  return {
    async suggest(user, input) {
      requireUser(user, 'organizer');
      const event = {
        title: requiredText(input.title, 'Title', 120),
        date: requiredText(input.date, 'Date', 50),
        venue: requiredText(input.venue, 'Venue', 150),
        notes: input.notes ? requiredText(input.notes, 'Notes', 500) : ''
      };
      if (!client) return { suggestion: null, message: fallback };
      const controller = new AbortController();
      let deadline;
      let text;
      try {
        text = await Promise.race([
          Promise.resolve().then(() => client.suggest(event, controller.signal)),
          new Promise((_, reject) => {
            deadline = setTimeout(() => {
              controller.abort();
              reject(new Error('Suggestion timeout'));
            }, timeout);
          })
        ]);
      } catch {
        return { suggestion: null, message: fallback };
      } finally {
        clearTimeout(deadline);
      }
      const suggestion = typeof text === 'string' && text.trim();
      if (!suggestion || suggestion.length > 1200 || /[<>\x00-\x08\x0b\x0c\x0e-\x1f]/.test(suggestion)) {
        return { suggestion: null, message: fallback };
      }
      return { suggestion };
    }
  };
}

module.exports = { descriptionService, fallback };
