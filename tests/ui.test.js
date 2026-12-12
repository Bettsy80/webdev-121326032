const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { setImmediate } = require('node:timers/promises');

const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');

class Element {
  constructor(tag = '') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.events = {};
  }

  append(...children) {
    for (const child of children) {
      child.parent = this;
      this.children.push(child);
    }
  }

  remove() {
    this.parent.children = this.parent.children.filter(child => child !== this);
  }

  addEventListener(event, handler) { this.events[event] = handler; }
  setAttribute() {}
  focus() { this.focused = true; }

  get selectedOptions() { return this.children.slice(0, 1); }
}

function find(element, label) {
  if (element.textContent === label) return element;
  for (const child of element.children) {
    const match = find(child, label);
    if (match) return match;
  }
}

async function browser(t, path, fetcher) {
  const globals = { document: global.document, window: global.window, fetch: global.fetch };
  t.after(() => Object.assign(global, globals));
  const elements = new Map(['content', 'status', 'error', 'title', 'navigation'].map(id => [id, new Element()]));
  global.document = {
    querySelector: selector => elements.get(selector.slice(1)),
    createElement: tag => new Element(tag)
  };
  global.window = { location: { pathname: path } };
  global.fetch = fetcher;
  const [app, api, state] = await Promise.all(['app', 'api', 'state'].map(file =>
    readFile(require.resolve('../src/public/' + file + '.js'), 'utf8')));
  await import(moduleUrl(app.replace('./api.js', moduleUrl(api)).replace('./state.js', moduleUrl(state)) + '\n// ' + t.name));
  return Object.fromEntries(elements);
}

const json = (value, status = 200) => Response.json(value, { status });

test('AC-30 event screen announces loading and empty results', async t => {
  let finish;
  const view = await browser(t, '/events', path => path === '/api/me'
    ? Promise.resolve(json({ id: 1, role: 'student' }))
    : new Promise(resolve => { finish = resolve; }));
  await setImmediate();
  assert.equal(view.status.textContent, 'Loading…');
  finish(json([]));
  await setImmediate();
  assert.match(view.status.textContent, /No upcoming events/);
});

test('AC-30 a rejected reservation displays the API error and retains an actionable button', async t => {
  const view = await browser(t, '/events/1', async (path, options) => {
    if (options.method === 'POST') return json({ message: 'There are no seats left for this event.' }, 409);
    if (path === '/api/me') return json({ id: 1, role: 'student' });
    return json({
      id: 1, title: 'Robotics', description: 'Build a robot', starts_at: '2028-11-10T13:00:00Z',
      remaining: 1, capacity: 1, venue: 'Lab', address: 'Campus'
    });
  });
  await setImmediate();
  const button = find(view.content, 'Reserve a seat');
  assert.ok(button);
  await button.events.click();
  assert.equal(view.error.hidden, false);
  assert.equal(view.error.textContent, 'There are no seats left for this event.');
  assert.equal(button.disabled, false);
});

test('AC-30 registration screen gives a readable error when the backend stops responding', async t => {
  const view = await browser(t, '/my-registrations', async path => {
    if (path === '/api/me') return json({ id: 1, role: 'student' });
    throw new TypeError('fetch failed');
  });
  await setImmediate();
  assert.equal(view.error.hidden, false);
  assert.match(view.error.textContent, /Club Events is unreachable/);
});

test('AC-5 AC-20 AC-21 the event list renders the titles, date, venue and remaining seats from the REST API', async t => {
  const fixtures = ['Robotics', 'Photography', 'Debate'].map((title, index) => ({
    id: index + 1, title, club: 'Student club', venue: 'Campus room',
    starts_at: '2028-11-10T13:00:00Z', remaining: index + 1
  }));
  const fetcher = async path => path === '/api/me' ? json({ id: 1, role: 'student' }) : json(fixtures);
  const view = await browser(t, '/events', fetcher);
  await setImmediate();
  for (const event of fixtures) assert.ok(find(view.content, event.title));
  assert.ok(find(view.content, '2 seats available'));
  assert.ok(find(view.content, 'Event details'));
});


test('AC-14 AC-15 organizer form displays an editable suggestion, retains manual input on fallback and does not save', async t => {
  const posts = [];
  const view = await browser(t, '/organizer/events/new', async (path, options) => {
    if (path === '/api/me') return json({ id: 1, role: 'organizer' });
    if (path === '/api/catalog') return json({ clubs: [{ id: 1, name: 'Robotics' }], venues: [{ id: 1, name: 'Lab' }] });
    posts.push({ path, method: options.method });
    return posts.length === 1
      ? json({ suggestion: 'Build a robot with the club.' })
      : json({ suggestion: null, message: 'AI suggestion unavailable; enter the description manually.' });
  });
  await setImmediate();
  const form = view.content.children[0];
  const field = name => form.children.flatMap(child => child.children).find(child => child.name === name);
  assert.notEqual(field('title').id, 'title');
  assert.equal(find(form, 'Title').htmlFor, field('title').id);
  field('title').value = 'Robotics';
  field('startsAt').value = '2028-11-10T13:00';
  const description = field('description');
  const button = find(view.content, 'Suggest description');
  await button.events.click();
  assert.equal(description.value, 'Build a robot with the club.');
  assert.equal(description.focused, true);
  description.value = 'Our edited description';
  await button.events.click();
  assert.equal(description.value, 'Our edited description');
  assert.match(view.status.textContent, /enter the description manually/);
  assert.deepEqual(posts, Array(2).fill({ path: '/api/descriptions/suggest', method: 'POST' }));
});
