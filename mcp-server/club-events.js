const { AppError } = require('../src/services/rules');

const emptySchema = { type: 'object', properties: {}, additionalProperties: false };
const idSchema = field => ({
  type: 'object',
  properties: { [field]: { type: 'integer', minimum: 1 } },
  required: [field],
  additionalProperties: false
});

const projectTools = [
  { name: 'list_events', description: 'List upcoming club events, venues and remaining seats.', inputSchema: emptySchema },
  { name: 'register_for_event', description: 'Reserve one available event seat for the signed-in student.', inputSchema: idSchema('eventId') },
  { name: 'cancel_registration', description: 'Cancel a registration that belongs to the signed-in student.', inputSchema: idSchema('registrationId') }
];

async function callProjectTool(services, token, name, args) {
  const user = await services.auth.sessionUser(token, 'mcp');
  if (!user) throw new AppError(401, 'SIGN_IN_REQUIRED', 'Configure a valid Club Events MCP token.');
  const definition = projectTools.find(tool => tool.name === name);
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      Object.keys(args).some(key => !Object.hasOwn(definition.inputSchema.properties, key))) {
    throw new AppError(422, 'INVALID_INPUT', 'Supply only the arguments defined for this tool.');
  }
  switch (name) {
    case 'list_events': return services.events.listUpcoming(user);
    case 'register_for_event': return services.registrations.registerForEvent(user, args.eventId);
    case 'cancel_registration': return services.registrations.cancelRegistration(user, args.registrationId);
  }
}

module.exports = { projectTools, callProjectTool };
